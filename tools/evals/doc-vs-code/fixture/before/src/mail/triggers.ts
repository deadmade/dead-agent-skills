// Sends each order the mails its progress has earned, once each.
import type { OrderMailKind } from '../notifications.ts';
import { languageFor, orderMail } from '../notifications.ts';
import { allOrders, findOrder } from '../store.ts';
import type { Order } from '../types.ts';
import { send } from './outbox.ts';

// The kinds already sent, by order ID.
const sent = new Map<string, Set<OrderMailKind>>();

/** The mails an order has earned so far. */
export function due(order: Order): OrderMailKind[] {
  const kinds: OrderMailKind[] = [];
  if (order.paidAt) kinds.push('paid');
  if (order.shippedAt) kinds.push('shipped');
  if (order.status === 'cancelled') kinds.push('cancelled');
  return kinds;
}

function sendDue(order: Order, now: Date): number {
  let done = sent.get(order.id);
  if (!done) {
    done = new Set();
    sent.set(order.id, done);
  }
  let count = 0;
  for (const kind of due(order)) {
    if (done.has(kind)) continue;
    send(orderMail(kind, order, languageFor(order.country)), now);
    done.add(kind);
    count++;
  }
  return count;
}

/** Queues every mail an order has earned and not had yet. Returns how many it queued. */
export function sendOrderMails(now: Date): number {
  let count = 0;
  for (const order of allOrders()) count += sendDue(order, now);
  return count;
}

/** The kinds of mail an order has had, in the order they were queued. */
export function mailsSentFor(orderId: string): OrderMailKind[] {
  if (!findOrder(orderId)) return [];
  return [...(sent.get(orderId) ?? [])];
}
