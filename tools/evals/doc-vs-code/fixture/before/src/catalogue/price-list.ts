import { ValidationError } from '../errors.ts';
import { parseEur } from '../money.ts';
import { isListed, setPrice } from './catalogue.ts';

export interface PriceRow {
  sku: string;
  cents: number;
}

function readRow(row: Readonly<Record<string, string>>, line: number): PriceRow {
  const sku = (row.sku ?? '').trim().toUpperCase();
  if (!isListed(sku)) throw new ValidationError(`line ${line}: ${sku || 'an empty SKU'} is not in the catalogue`);
  let cents: number;
  try {
    cents = parseEur(row.price ?? '');
  } catch {
    throw new ValidationError(`line ${line}: ${row.price} is not a price`);
  }
  if (cents <= 0) throw new ValidationError(`line ${line}: a price must be more than 0`);
  return { sku, cents };
}

/** Checks every row of a price list, then sets each price. Nothing is set when any row is wrong. */
export function applyPriceList(rows: readonly Readonly<Record<string, string>>[]): number {
  // Line 1 of the file is the header.
  const prices = rows.map((row, i) => readRow(row, i + 2));
  for (const { sku, cents } of prices) setPrice(sku, cents);
  return prices.length;
}
