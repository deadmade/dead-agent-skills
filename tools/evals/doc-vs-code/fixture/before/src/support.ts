import { entriesFor } from './audit.ts';
import { send } from './mail/outbox.ts';
import type { Mail } from './notifications.ts';
import { languageFor, statusMail } from './notifications.ts';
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

/** Notes whose text contains `text`, ignoring case, newest first. */
export function searchNotes(text: string): Note[] {
  const wanted = text.trim().toLowerCase();
  if (wanted === '') return [];
  return notes.filter((n) => n.text.toLowerCase().includes(wanted)).sort((a, b) => b.at.getTime() - a.at.getTime());
}

/** How many notes each agent wrote, for the team lead. */
export function notesPerAgent(): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const note of notes) counts[note.agent] = (counts[note.agent] ?? 0) + 1;
  return counts;
}

/** Deletes every note written before `cutoff`. Returns how many it deleted. */
export function dropNotesBefore(cutoff: Date): number {
  const keep = notes.filter((n) => n.at >= cutoff);
  const dropped = notes.length - keep.length;
  notes.splice(0, notes.length, ...keep);
  return dropped;
}

/** Every declined card on an order, oldest first. */
export const paymentHistory = (orderId: string): Date[] => [...getOrder(orderId).declinedAt];

/** Sends the mail for the order's current status again, when a customer says it never came. */
export function resendStatusMail(orderId: string, now: Date): Mail | undefined {
  const order = getOrder(orderId);
  const mail = statusMail(order, languageFor(order.country));
  if (mail) send(mail, now);
  return mail;
}

export interface TimelineEntry {
  at: Date;
  what: string;
  by: string;
}

/** What happened to an order, oldest first, as support sees it on one screen. */
export function orderTimeline(orderId: string): TimelineEntry[] {
  const order = getOrder(orderId);
  const entries: TimelineEntry[] = [
    ...entriesFor(orderId).map((e) => ({ at: e.at, what: e.from ? `${e.from} -> ${e.to}` : e.to, by: e.actor })),
    ...order.declinedAt.map((at) => ({ at, what: 'card declined', by: 'payment-provider' })),
    ...notesFor(orderId).map((n) => ({ at: n.at, what: `note: ${n.text}`, by: n.agent })),
  ];
  if (order.shippedAt) {
    entries.push({ at: order.shippedAt, what: `handed to carrier (${order.trackingCode ?? '-'})`, by: 'carrier' });
  }
  if (order.deliveredAt) {
    entries.push({ at: order.deliveredAt, what: 'delivered', by: 'carrier' });
  }
  return entries.sort((a, b) => a.at.getTime() - b.at.getTime());
}
