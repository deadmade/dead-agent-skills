// The warehouse's stock report: what is on the shelves, what open orders hold and what runs low.
import { listItems } from '../catalogue/catalogue.ts';
import { writeCsv } from '../csv.ts';
import { heldQuantity } from '../holds.ts';
import { stockLevels } from '../inventory.ts';
import { binOf } from './bins.ts';

export interface StockRow {
  sku: string;
  name: string;
  bin: string;
  available: number;
  held: number;
  low: boolean;
}

export const LOW_STOCK = 10;

/** One row per catalogue item, sorted by bin. */
export function stockReport(low = LOW_STOCK): StockRow[] {
  const levels = stockLevels();
  return listItems()
    .map((item) => {
      const available = levels[item.sku] ?? 0;
      return {
        sku: item.sku,
        name: item.name,
        bin: binOf(item.sku),
        available,
        held: heldQuantity(item.sku),
        low: available < low,
      };
    })
    .sort((a, b) => (a.bin < b.bin ? -1 : a.bin > b.bin ? 1 : 0));
}

/** The rows that run low, for the buyer's morning mail. */
export const lowStock = (low = LOW_STOCK): StockRow[] => stockReport(low).filter((row) => row.low);

export function stockReportCsv(rows: readonly StockRow[]): string {
  return writeCsv(
    ['sku', 'name', 'bin', 'available', 'held', 'low'],
    rows.map((r) => ({ ...r, low: r.low ? 'yes' : '' })),
  );
}

export interface Reorder {
  sku: string;
  name: string;
  bin: string;
  quantity: number;
}

/** What to order from suppliers so every item is back at `target` beyond what open orders hold. */
export function reorderList(target = 4 * LOW_STOCK): Reorder[] {
  return stockReport()
    .filter((row) => row.available < target)
    .map((row) => ({ sku: row.sku, name: row.name, bin: row.bin, quantity: target - row.available }));
}

/** The bins of each aisle, for the floor plan by the door. */
export function aisles(): Record<string, string[]> {
  const plan: Record<string, string[]> = {};
  for (const row of stockReport()) {
    const aisle = row.bin.slice(0, row.bin.indexOf('-'));
    (plan[aisle] ??= []).push(row.bin);
  }
  return plan;
}
