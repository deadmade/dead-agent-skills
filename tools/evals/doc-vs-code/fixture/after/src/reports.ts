// The daily sales report for finance: paid and shipped orders created on one UTC day, by delivery country.
import { DAY } from './clock.ts';
import { writeCsv } from './csv.ts';
import { formatEur } from './money.ts';
import { breakdown } from './pricing.ts';
import { ordersBetween } from './store.ts';
import type { Order } from './types.ts';

export interface CountrySales {
  country: string;
  orders: number;
  goods: number;
  discount: number;
  shipping: number;
}

const SOLD = new Set(['paid', 'shipped']);

const startOfDay = (date: Date): Date => new Date(Math.floor(date.getTime() / DAY) * DAY);

function addTo(row: CountrySales, order: Order): void {
  const b = breakdown(order);
  row.orders++;
  row.goods += b.goods;
  row.discount += b.discount;
  row.shipping += b.shipping;
}

/** Sales for the UTC day before `now`, one row per country, sorted by country code. */
export function dailySales(now: Date): CountrySales[] {
  const to = startOfDay(now);
  const from = new Date(to.getTime() - DAY);
  const byCountry = new Map<string, CountrySales>();
  for (const order of ordersBetween(from, to)) {
    if (!SOLD.has(order.status)) continue;
    let row = byCountry.get(order.country);
    if (!row) {
      row = { country: order.country, orders: 0, goods: 0, discount: 0, shipping: 0 };
      byCountry.set(order.country, row);
    }
    addTo(row, order);
  }
  return [...byCountry.values()].sort((a, b) => a.country.localeCompare(b.country));
}

export function reportCsv(rows: readonly CountrySales[]): string {
  return writeCsv(
    ['country', 'orders', 'goods', 'discount', 'shipping'],
    rows.map((r) => ({
      country: r.country,
      orders: r.orders,
      goods: formatEur(r.goods),
      discount: formatEur(r.discount),
      shipping: formatEur(r.shipping),
    })),
  );
}
