// Reminds customers of orders they haven't paid yet.
import { languageFor, REMINDER_AFTER_MS, reminderMail } from '../notifications.ts';
import { allOrders } from '../store.ts';
import type { Order } from '../types.ts';
import { minutesToPay } from '../unpaid.ts';
import { send } from './outbox.ts';

// Orders already reminded.
const reminded = new Set<string>();

const oldEnough = (o: Order, now: Date): boolean => now.getTime() - o.createdAt.getTime() >= REMINDER_AFTER_MS;

/** Sends the payment reminder to every pending order old enough for one. Returns how many it queued. */
export function sendPaymentReminders(now: Date): number {
  let count = 0;
  for (const o of allOrders()) {
    if (o.status !== 'pending' || reminded.has(o.id) || !oldEnough(o, now)) continue;
    if (send(reminderMail(o, languageFor(o.country), minutesToPay(o, now)), now)) count++;
    reminded.add(o.id);
  }
  return count;
}

export const wasReminded = (orderId: string): boolean => reminded.has(orderId);
