import type { Mail } from './notifications.ts';
import { statusMail } from './notifications.ts';
import { cancelOrder } from './orders/lifecycle.ts';
import { getOrder } from './store.ts';
import type { Order } from './types.ts';

export interface Note {
  orderId: string;
  agent: string;
  text: string;
  at: Date;
}

const notes: Note[] = [];

/** Cancels an order on a customer's behalf, for example after a phone call. */
export function cancelForCustomer(orderId: string, agent: string, now: Date): Order {
  return cancelOrder(orderId, `support:${agent}`, now);
}

export function addNote(orderId: string, agent: string, text: string, now: Date): Note {
  getOrder(orderId);
  const note = { orderId, agent, text: text.trim(), at: now };
  notes.push(note);
  return note;
}

export const notesFor = (orderId: string): Note[] => notes.filter((n) => n.orderId === orderId);

/** Every declined card on an order, oldest first. */
export const paymentHistory = (orderId: string): Date[] => [...getOrder(orderId).declinedAt];

/** The mail for the order's current status, to send again when a customer says it never came. */
export function resendStatusMail(orderId: string, language: 'de' | 'en'): Mail | undefined {
  return statusMail(getOrder(orderId), language);
}
