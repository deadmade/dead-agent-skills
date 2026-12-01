import { OrderError } from '../errors.ts';
import { consumeHold } from '../holds.ts';
import { total } from '../pricing.ts';
import { requestRefund } from '../refunds.ts';
import { getOrder, setStatus } from '../store.ts';
import type { Order, Status } from '../types.ts';
import { closeOrder } from './close.ts';

const CANCELLABLE = new Set<Status>(['pending', 'paid']);

/** Takes payment for a pending order. Returns the amount charged, in cents. */
export function payOrder(id: string, now: Date): number {
  const order = getOrder(id);
  if (order.status !== 'pending') throw new OrderError(`order ${id} is ${order.status}, not pending`);
  const cents = total(order);
  order.paidAt = now;
  setStatus(order, 'paid', 'payment-provider', now);
  return cents;
}

/** Cancels an order; a paid one is refunded. */
export function cancelOrder(id: string, actor: string, now: Date): Order {
  const order = getOrder(id);
  if (!CANCELLABLE.has(order.status)) {
    throw new OrderError(`order ${id} is ${order.status} and can't be cancelled`);
  }
  if (order.status === 'paid') requestRefund(order, now);
  closeOrder(order, 'cancelled', actor, now);
  return order;
}

/** Hands a paid order to the carrier at pickup. */
export function markShipped(id: string, trackingCode: string, now: Date): Order {
  const order = getOrder(id);
  if (order.status !== 'paid') throw new OrderError(`order ${id} is ${order.status}, not paid`);
  consumeHold(order.id);
  order.trackingCode = trackingCode;
  order.shippedAt = now;
  setStatus(order, 'shipped', 'carrier', now);
  return order;
}
