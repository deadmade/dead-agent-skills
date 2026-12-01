// Packs a paid order into the boxes the carrier collects.
import type { Order, OrderLine } from '../types.ts';
import { gramsOf } from './bins.ts';

export const MAX_PARCEL_GRAMS = 20_000;

export interface Box {
  lines: OrderLine[];
  grams: number;
}

/** Splits an order into boxes of at most MAX_PARCEL_GRAMS. */
export function packOrder(order: Order): Box[] {
  const boxes: Box[] = [];
  let current: Box = { lines: [], grams: 0 };
  for (const line of order.lines) {
    const grams = gramsOf(line.sku) * line.quantity;
    if (current.lines.length > 0 && current.grams + grams > MAX_PARCEL_GRAMS) {
      boxes.push(current);
      current = { lines: [], grams: 0 };
    }
    current.lines.push(line);
    current.grams += grams;
  }
  if (current.lines.length > 0) boxes.push(current);
  return boxes;
}

/** The carrier's weight band for a box, which decides the label. */
export function weightBand(box: Box): 'S' | 'M' | 'L' | 'XL' {
  const grams = box.grams;
  if (grams <= 2_000) return 'S';
  if (grams <= 5_000) return 'M';
  if (grams <= 10_000) return 'L';
  return 'XL';
}

/** The order's total weight in grams, without packing. */
export const orderGrams = (order: Order): number =>
  order.lines.reduce((sum, line) => sum + gramsOf(line.sku) * line.quantity, 0);
