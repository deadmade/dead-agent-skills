import { DAY, HOUR, MINUTE } from './clock.ts';
import { expireOverdue } from './expiry.ts';
import { issueCreditNotes } from './invoicing/credit-notes.ts';
import { issueInvoices } from './invoicing/invoices.ts';
import { creditShippedOrders } from './loyalty/earning.ts';
import { deliverMails } from './mail/outbox.ts';
import { sendPaymentReminders } from './mail/reminders.ts';
import { sendOrderMails } from './mail/triggers.ts';
import { payOutRefunds } from './payouts.ts';
import { runRetention } from './privacy/retention.ts';
import { pruneRateLimits } from './rate-limit.ts';
import { dailySales, reportCsv } from './reports.ts';

export interface Job {
  name: string;
  everyMs: number;
  run: (now: Date) => void;
}

export const JOBS: readonly Job[] = [
  { name: 'expire-unpaid', everyMs: MINUTE, run: (now) => void expireOverdue(now) },
  { name: 'prune-rate-limits', everyMs: 10 * MINUTE, run: pruneRateLimits },
  { name: 'daily-report', everyMs: DAY, run: (now) => console.log(reportCsv(dailySales(now))) },
  { name: 'send-order-mails', everyMs: MINUTE, run: (now) => void sendOrderMails(now) },
  { name: 'payment-reminders', everyMs: MINUTE, run: (now) => void sendPaymentReminders(now) },
  { name: 'deliver-mails', everyMs: MINUTE, run: (now) => void deliverMails(now) },
  { name: 'issue-invoices', everyMs: MINUTE, run: (now) => void issueInvoices(now) },
  { name: 'issue-credit-notes', everyMs: MINUTE, run: (now) => void issueCreditNotes(now) },
  { name: 'credit-points', everyMs: HOUR, run: (now) => void creditShippedOrders(now) },
  { name: 'pay-out-refunds', everyMs: HOUR, run: (now) => void payOutRefunds(now) },
  { name: 'retention', everyMs: DAY, run: (now) => void runRetention(now) },
];

/** Starts every job on its interval. Returns a function that stops them. */
export function startJobs(): () => void {
  const timers = JOBS.map((job) => setInterval(() => job.run(new Date()), job.everyMs));
  return () => {
    for (const timer of timers) clearInterval(timer);
  };
}
