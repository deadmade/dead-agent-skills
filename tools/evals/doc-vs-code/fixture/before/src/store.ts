import * as audit from './audit.ts';
import { customerKey } from './customers.ts';
import { OrderError } from './errors.ts';
import type { Order, Status } from './types.ts';

const orders = new Map<string, Order>();

/** Stores a new order and audits its first status. */
export function insert(order: Order, actor: string, now: Date): void {
  if (orders.has(order.id)) throw new OrderError(`order ${order.id} already exists`);
  orders.set(order.id, order);
  audit.record({ orderId: order.id, from: null, to: order.status, actor, at: now });
}

export function getOrder(id: string): Order {
  const order = orders.get(id);
  if (!order) throw new OrderError(`no order ${id}`);
  return order;
}

export const findOrder = (id: string): Order | undefined => orders.get(id);

export const allOrders = (): Order[] => [...orders.values()];

/** The pending orders of the customer with this key. */
export const openOrdersOf = (key: string): Order[] =>
  allOrders().filter((o) => o.status === 'pending' && customerKey(o.customerEmail) === key);

export function setStatus(order: Order, status: Status, actor: string, now: Date): void {
  const from = order.status;
  order.status = status;
  audit.record({ orderId: order.id, from, to: status, actor, at: now });
}

/** Merges changes into a stored order. */
export function patchOrder(id: string, changes: Partial<Order>): Order {
  return Object.assign(getOrder(id), changes);
}

export function ordersBetween(from: Date, to: Date): Order[] {
  return allOrders().filter((o) => o.createdAt >= from && o.createdAt < to);
}
