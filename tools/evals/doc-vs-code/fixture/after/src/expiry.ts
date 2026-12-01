import { closeOrder } from './orders/close.ts';
import { allOrders } from './store.ts';
import type { Order } from './types.ts';
import { paymentDeadline } from './unpaid.ts';

/** Expires every pending order whose payment window has closed. Returns the orders it expired. */
export function expireOverdue(now: Date): Order[] {
  const overdue = allOrders().filter((o) => o.status === 'pending' && now >= paymentDeadline(o));
  for (const order of overdue) closeOrder(order, 'expired', 'expiry-job', now);
  return overdue;
}
