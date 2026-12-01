// The newsletter. Customers subscribe at the checkout or in their account.
import { writeCsv } from '../csv.ts';
import { customerKey } from '../customers.ts';
import { ValidationError } from '../errors.ts';
import { send } from './outbox.ts';
import { suppress, unsuppress } from './suppression.ts';

interface Subscriber {
  email: string;
  since: Date;
}

// Subscribers by customer key.
const subscribers = new Map<string, Subscriber>();

export interface Issue {
  subject: string;
  body: string;
  sentAt: Date;
  recipients: number;
}

const issues: Issue[] = [];

export function subscribe(email: string, now: Date): void {
  const key = customerKey(email);
  if (!subscribers.has(key)) subscribers.set(key, { email: email.trim(), since: now });
  unsuppress(email);
}

/** Ends a customer's newsletter subscription. */
export function unsubscribe(email: string, now: Date): void {
  subscribers.delete(customerKey(email));
  suppress(email, now);
}

export const isSubscribed = (email: string): boolean => subscribers.has(customerKey(email));

export const subscriberCount = (): number => subscribers.size;

/** Queues one issue for every subscriber. Returns how many mails it queued. */
export function sendNewsletter(subject: string, body: string, now: Date): number {
  if (subject.trim() === '' || body.trim() === '') throw new ValidationError('a newsletter needs a subject and a body');
  let count = 0;
  for (const { email } of subscribers.values()) {
    const footer = `\n\n--\n${now.toISOString().slice(0, 10)}`;
    if (send({ to: email, subject: subject.trim(), body: `${body.trim()}${footer}`, topic: 'marketing' }, now)) count++;
  }
  issues.push({ subject: subject.trim(), body: body.trim(), sentAt: now, recipients: count });
  return count;
}

/** The subscribers as CSV, oldest first, for the newsletter provider. */
export function subscribersCsv(): string {
  const rows = [...subscribers.values()]
    .sort((a, b) => a.since.getTime() - b.since.getTime())
    .map((s) => ({ email: s.email, since: s.since.toISOString().slice(0, 10) }));
  return writeCsv(['email', 'since'], rows);
}

/** Every issue sent, newest first, for the archive page. */
export const pastIssues = (): Issue[] =>
  issues.map((issue) => ({ ...issue })).sort((a, b) => b.sentAt.getTime() - a.sentAt.getTime());
