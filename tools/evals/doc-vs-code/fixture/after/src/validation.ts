import { isListed, maxPerLine } from './catalogue/catalogue.ts';
import { ValidationError } from './errors.ts';
import type { NewLine } from './types.ts';

/** Rejects a line whose quantity is not a whole number from 1 to 99, or whose SKU isn't listed. */
export function validateLine(line: NewLine): void {
  if (!isListed(line.sku)) throw new ValidationError(`${line.sku} is not in the catalogue`);
  const q = line.quantity;
  if (!Number.isInteger(q) || q < 1 || q > maxPerLine(line.sku)) {
    throw new ValidationError(`${q} is not a quantity we take for ${line.sku}`);
  }
}

export function validateLines(lines: readonly NewLine[]): void {
  if (lines.length === 0) throw new ValidationError('an order needs at least one line');
  for (const line of lines) validateLine(line);
}
