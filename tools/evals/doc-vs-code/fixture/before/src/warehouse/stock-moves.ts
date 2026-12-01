// Goods that come back onto the shelves from outside an order, kept for the stock count.
import { restock } from '../inventory.ts';
import type { ReturnRequest } from '../returns.ts';

export interface StockMove {
  sku: string;
  quantity: number;
  returnId: string;
  at: Date;
}

const moves: StockMove[] = [];

/** Puts a return's items back into what can be sold. */
export function restockReturn(request: ReturnRequest, now: Date): void {
  for (const line of request.lines) {
    restock(line.sku, line.quantity);
    moves.push({ sku: line.sku, quantity: line.quantity, returnId: request.id, at: now });
  }
}

/** A SKU's moves, oldest first. */
export const stockMovesFor = (sku: string): StockMove[] => moves.filter((m) => m.sku === sku).map((m) => ({ ...m }));

/** The moves between two moments, `from` included and `to` not, for the monthly stock count. */
export const stockMovesBetween = (from: Date, to: Date): StockMove[] =>
  moves.filter((m) => m.at >= from && m.at < to).map((m) => ({ ...m }));

/** How much of each SKU came back between two moments. */
export function returnedBetween(from: Date, to: Date): Record<string, number> {
  const totals: Record<string, number> = {};
  for (const move of stockMovesBetween(from, to)) totals[move.sku] = (totals[move.sku] ?? 0) + move.quantity;
  return totals;
}
