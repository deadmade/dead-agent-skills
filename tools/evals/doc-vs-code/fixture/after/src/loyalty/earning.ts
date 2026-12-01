// Earning loyalty points for orders.
import { entriesSince } from '../audit.ts';
import { chargedCents } from '../payments.ts';
import { getOrder } from '../store.ts';
import type { Order } from '../types.ts';
import { credit } from './ledger.ts';

// Orders whose points are on a balance.
const credited = new Set<string>();

/** One point per full euro charged for the order. */
export const pointsFor = (order: Order): number => Math.floor(chargedCents(order.id) / 100);

/** Credits the points of every order that has shipped since the last run. Returns how many orders it credited. */
export function creditShippedOrders(now: Date): number {
  let count = 0;
  for (const entry of entriesSince(new Date(0))) {
    if (entry.to !== 'shipped' || credited.has(entry.orderId)) continue;
    const order = getOrder(entry.orderId);
    credit(order.customerEmail, pointsFor(order), `order ${order.id}`, entry.at);
    credited.add(order.id);
    count++;
  }
  return count;
}

export const isCredited = (orderId: string): boolean => credited.has(orderId);
