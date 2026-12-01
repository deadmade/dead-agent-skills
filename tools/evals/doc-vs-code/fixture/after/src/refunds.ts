import { total } from './pricing.ts';
import type { Order } from './types.ts';

export interface Refund {
  orderId: string;
  cents: number;
  requestedAt: Date;
}

// Refunds waiting for the payment provider, oldest first.
const queue: Refund[] = [];

/** Queues a refund for a paid order. */
export function requestRefund(order: Order, now: Date): Refund {
  const refund = { orderId: order.id, cents: total(order), requestedAt: now };
  queue.push(refund);
  return refund;
}

export const pendingRefunds = (): readonly Refund[] => [...queue];

/** Hands every queued refund to the caller and empties the queue. */
export function takeRefunds(): Refund[] {
  return queue.splice(0, queue.length);
}

export const refundedCents = (orderId: string): number =>
  queue.filter((r) => r.orderId === orderId).reduce((sum, r) => sum + r.cents, 0);
