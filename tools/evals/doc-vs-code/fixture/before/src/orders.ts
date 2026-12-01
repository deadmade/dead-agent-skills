import * as audit from './audit.ts';
import { priceOf } from './catalogue.ts';
import { discountPercent } from './discounts.ts';
import { newOrderId } from './ids.ts';
import { release, reserve } from './inventory.ts';
import { checkRateLimit } from './rate-limit.ts';
import { checkCountry, shippingFee } from './shipping.ts';
import { validateQuantity } from './validation.ts';

export type Status = 'pending' | 'paid' | 'shipped' | 'cancelled' | 'expired';

export interface OrderLine {
  sku: string;
  quantity: number;
}

export interface Order {
  id: string;
  customerEmail: string;
  country: string;
  lines: OrderLine[];
  discountPercent: number;
  status: Status;
  createdAt: Date;
  trackingCode?: string;
}

export interface NewOrder {
  idempotencyKey: string;
  email: string;
  country: string;
  lines: OrderLine[];
  discountCode?: string;
}

export class OrderError extends Error {}

export const MAX_UNPAID_ORDERS = 5;

export const orders = new Map<string, Order>();
const byIdempotencyKey = new Map<string, Order>();

export function getOrder(id: string): Order {
  const order = orders.get(id);
  if (!order) throw new OrderError(`no order ${id}`);
  return order;
}

export function subtotal(order: Order): number {
  return order.lines.reduce((sum, line) => sum + priceOf(line.sku) * line.quantity, 0);
}

// In cents: the subtotal, less the discount, plus shipping.
export function total(order: Order): number {
  const sub = subtotal(order);
  return sub - Math.round((sub * order.discountPercent) / 100) + shippingFee(sub);
}

export function setStatus(order: Order, status: Status, actor: string, now: Date): void {
  order.status = status;
  audit.record(order.id, status, actor, now);
}

export function createOrder(input: NewOrder, now: Date): Order {
  const earlier = byIdempotencyKey.get(input.idempotencyKey);
  if (earlier) return earlier;

  const email = input.email.trim();
  checkRateLimit(email, now);
  checkCountry(input.country);
  for (const line of input.lines) validateQuantity(line.quantity);
  const unpaid = [...orders.values()].filter((o) => o.customerEmail === email && o.status === 'pending');
  if (unpaid.length >= MAX_UNPAID_ORDERS) throw new OrderError(`${email} has too many unpaid orders`);

  const order: Order = {
    id: newOrderId(),
    customerEmail: email,
    country: input.country,
    lines: input.lines.map(({ sku, quantity }) => ({ sku, quantity })),
    discountPercent: discountPercent(input.discountCode),
    status: 'pending',
    createdAt: now,
  };
  for (const line of order.lines) reserve(line.sku, line.quantity);
  orders.set(order.id, order);
  byIdempotencyKey.set(input.idempotencyKey, order);
  audit.record(order.id, order.status, email, now);
  return order;
}

// Returns the amount charged, in cents.
export function payOrder(id: string, now: Date): number {
  const order = getOrder(id);
  if (order.status !== 'pending') throw new OrderError(`order ${id} is ${order.status}, not pending`);
  setStatus(order, 'paid', 'payment-provider', now);
  return total(order);
}

export function cancelOrder(id: string, actor: string, now: Date): Order {
  const order = getOrder(id);
  if (order.status !== 'pending') throw new OrderError(`order ${id} is ${order.status} and can't be cancelled`);
  for (const line of order.lines) release(line.sku, line.quantity);
  setStatus(order, 'cancelled', actor, now);
  return order;
}

// Called by the carrier's pickup webhook.
export function markShipped(id: string, trackingCode: string): Order {
  const order = getOrder(id);
  if (order.status !== 'paid') throw new OrderError(`order ${id} is ${order.status}, not paid`);
  order.status = 'shipped';
  order.trackingCode = trackingCode;
  return order;
}
