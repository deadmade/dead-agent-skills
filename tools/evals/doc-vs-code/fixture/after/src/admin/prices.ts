// Price changes made by staff, one item at a time.
import { priceOf, setPrice } from '../catalogue/catalogue.ts';
import { assertRole } from './staff.ts';

export interface PriceChange {
  sku: string;
  from: number;
  to: number;
  by: string;
  at: Date;
}

const history: PriceChange[] = [];

/** Changes one item's price, in cents. */
export function changePrice(staff: string, sku: string, cents: number, now: Date): PriceChange {
  assertRole(staff, 'admin');
  const from = priceOf(sku);
  setPrice(sku, cents);
  const change = { sku, from, to: cents, by: staff, at: now };
  history.push(change);
  return { ...change };
}

/** An item's price changes, oldest first. */
export const priceHistory = (sku: string): PriceChange[] =>
  history.filter((change) => change.sku === sku).map((change) => ({ ...change }));

/** Every change one staff member made, oldest first. */
export const changesBy = (staff: string): PriceChange[] =>
  history.filter((change) => change.by === staff).map((change) => ({ ...change }));
