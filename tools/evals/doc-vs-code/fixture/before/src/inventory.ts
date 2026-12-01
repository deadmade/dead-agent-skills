import { OrderError } from './errors.ts';

// What can still be sold, by SKU.
const stock = new Map<string, number>();

export function setStock(sku: string, quantity: number): void {
  if (!Number.isInteger(quantity) || quantity < 0) throw new RangeError(`${quantity} is not a stock level`);
  stock.set(sku, quantity);
}

export const available = (sku: string): number => stock.get(sku) ?? 0;

/** Takes `quantity` of a SKU out of what can be sold. */
export function reserve(sku: string, quantity: number): void {
  const left = available(sku);
  if (left < quantity) throw new OrderError(`not enough ${sku} in stock`);
  stock.set(sku, left - quantity);
}

/** Puts `quantity` of a SKU back into what can be sold. */
export function restock(sku: string, quantity: number): void {
  stock.set(sku, available(sku) + quantity);
}

export function stockLevels(): Record<string, number> {
  return Object.fromEntries([...stock].sort(([a], [b]) => a.localeCompare(b)));
}
