import { reserve, restock } from './inventory.ts';
import type { OrderLine } from './types.ts';

// The stock each order holds, from creation until it ships or closes.
const holds = new Map<string, OrderLine[]>();

export function placeHold(orderId: string, lines: OrderLine[]): void {
  for (const line of lines) reserve(line.sku, line.quantity);
  holds.set(orderId, lines);
}

/** Gives an order's held stock back. */
export function releaseHold(orderId: string): void {
  const lines = holds.get(orderId);
  if (!lines) return;
  for (const line of lines) restock(line.sku, line.quantity);
  holds.delete(orderId);
}

/** Ends a hold whose stock has left the warehouse. */
export function consumeHold(orderId: string): void {
  holds.delete(orderId);
}

export const isHeld = (orderId: string): boolean => holds.has(orderId);

export function heldQuantity(sku: string): number {
  let quantity = 0;
  for (const lines of holds.values()) {
    for (const line of lines) if (line.sku === sku) quantity += line.quantity;
  }
  return quantity;
}
