// Price lists uploaded as CSV with the columns `sku` and `price`, such as `MUG-01,12.90`.
import { applyPriceList } from '../catalogue/price-list.ts';
import { parseCsv } from '../csv.ts';
import { assertRole } from './staff.ts';

/** Sets every price in an uploaded list. Returns how many prices it set. */
export function importPriceList(staff: string, csv: string): number {
  assertRole(staff, 'admin');
  return applyPriceList(parseCsv(csv));
}
