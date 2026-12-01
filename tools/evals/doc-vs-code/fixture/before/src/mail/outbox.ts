// Mails wait here until the delivery job hands them to the transport.
import { customerKey } from '../customers.ts';
import type { Mail } from '../notifications.ts';
import { isSuppressed } from './suppression.ts';
import { deliver } from './transport.ts';

export interface QueuedMail {
  mail: Mail;
  queuedAt: Date;
  attempts: number;
  sentAt?: Date;
}

const waiting: QueuedMail[] = [];
const done: QueuedMail[] = [];

/** Queues a mail for delivery. Returns false when the mail is not queued. */
export function send(mail: Mail, now: Date): boolean {
  if (mail.topic === 'marketing' && isSuppressed(mail.to)) return false;
  waiting.push({ mail: { ...mail }, queuedAt: now, attempts: 0 });
  return true;
}

/** The mails still waiting for delivery, oldest first. */
export const queued = (): Mail[] => waiting.map((q) => ({ ...q.mail }));

/** Every mail queued for this address, delivered or still waiting, oldest first. */
export function mailsTo(email: string): Mail[] {
  const key = customerKey(email);
  return [...done, ...waiting]
    .filter((q) => customerKey(q.mail.to) === key)
    .sort((a, b) => a.queuedAt.getTime() - b.queuedAt.getTime())
    .map((q) => ({ ...q.mail }));
}

/** Hands every waiting mail to the transport. A refused mail waits for the next run. Returns how many went out. */
export function deliverMails(now: Date): number {
  let sent = 0;
  for (const item of waiting.splice(0, waiting.length)) {
    item.attempts++;
    if (deliver(item.mail)) {
      item.sentAt = now;
      done.push(item);
      sent++;
    } else {
      waiting.push(item);
    }
  }
  return sent;
}

/** Waiting mails the transport has refused at least once, for support to look into. */
export const stuck = (): QueuedMail[] =>
  waiting.filter((q) => q.attempts > 0).map((q) => ({ ...q, mail: { ...q.mail } }));
