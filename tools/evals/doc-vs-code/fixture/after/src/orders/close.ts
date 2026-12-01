import { releaseHold } from '../holds.ts';
import { setStatus } from '../store.ts';
import type { Order } from '../types.ts';

/** Ends an order that won't ship. */
export function closeOrder(order: Order, status: 'cancelled' | 'expired', actor: string, now: Date): void {
  releaseHold(order.id);
  setStatus(order, status, actor, now);
}
