// What a signed-in customer can do with their own orders.
import { customerKey } from '../customers.ts';
import { OrderError } from '../errors.ts';
import { parseOrderId } from '../ids.ts';
import { cancelOrder } from '../orders/lifecycle.ts';
import { allOrders, findOrder, patchOrder } from '../store.ts';
import type { Address, Order } from '../types.ts';
import { minutesToPay } from '../unpaid.ts';
import { assertSelfService, offeredActions } from './self-service.ts';

const owns = (email: string, order: Order): boolean => customerKey(order.customerEmail) === customerKey(email);

/** The customer's orders, newest first. */
export const listMyOrders = (email: string): Order[] =>
  allOrders()
    .filter((o) => owns(email, o))
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

/** One of the customer's own orders, by the ID they typed, or undefined. */
export function findMyOrder(email: string, typed: string): Order | undefined {
  const id = parseOrderId(typed);
  const order = id === undefined ? undefined : findOrder(id);
  return order && owns(email, order) ? order : undefined;
}

function myOrder(email: string, orderId: string): Order {
  const order = findMyOrder(email, orderId);
  if (!order) throw new OrderError(`${email} has no order ${orderId}`);
  return order;
}

export function cancelFromAccount(email: string, orderId: string, now: Date): Order {
  const order = myOrder(email, orderId);
  assertSelfService('cancel', order);
  return cancelOrder(order.id, 'customer', now);
}

export function changeAddress(email: string, orderId: string, address: Address): Order {
  const order = myOrder(email, orderId);
  assertSelfService('changeAddress', order);
  return patchOrder(order.id, { address: { ...address } });
}

/** What the account page shows for one order. */
export function orderSummary(email: string, orderId: string, now: Date) {
  const order = myOrder(email, orderId);
  return {
    id: order.id,
    status: order.status,
    minutesToPay: minutesToPay(order, now),
    trackingCode: order.trackingCode,
    actions: offeredActions(order),
  };
}
