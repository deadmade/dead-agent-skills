import { MINUTE } from './clock.ts';
import { OrderError } from './errors.ts';
import { openOrdersOf } from './store.ts';
import type { Order } from './types.ts';

export const PAYMENT_WINDOW_MS = 30 * MINUTE;

// Raised from 3 for the spring campaign.
export const MAX_UNPAID_ORDERS = 5;

/** When an unpaid order's payment window closes. */
export function paymentDeadline(order: Order): Date {
  const from = order.declinedAt.at(-1) ?? order.createdAt;
  return new Date(from.getTime() + PAYMENT_WINDOW_MS);
}

/** Whole minutes left to pay, for the account page. */
export function minutesToPay(order: Order, now: Date): number {
  if (order.status !== 'pending') return 0;
  return Math.max(0, Math.floor((paymentDeadline(order).getTime() - now.getTime()) / MINUTE));
}

/** Throws when the customer with this key can't hold another unpaid order. */
export function assertUnpaidRoom(key: string): void {
  const open = openOrdersOf(key).length;
  if (open >= MAX_UNPAID_ORDERS) {
    throw new OrderError(`${key} has ${open} unpaid orders; pay or cancel one first`);
  }
}

export const unpaidCount = (key: string): number => openOrdersOf(key).length;
