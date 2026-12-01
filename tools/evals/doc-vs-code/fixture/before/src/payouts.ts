// Pays queued refunds out through the payment provider.
import type { Refund } from './refunds.ts';
import { takeRefunds } from './refunds.ts';

export interface Payout {
  orderId: string;
  cents: number;
  reference: string;
  paidAt: Date;
}

/** Sends one refund to the provider. Returns the provider's reference. */
export type Provider = (refund: Refund) => string;

let provider: Provider = (refund) => `PO-${refund.orderId}-${refund.requestedAt.getTime()}`;

const payouts: Payout[] = [];

export function setProvider(next: Provider): void {
  provider = next;
}

/** Hands every queued refund to the provider. Returns how many it paid out. */
export function payOutRefunds(now: Date): number {
  const refunds = takeRefunds();
  for (const refund of refunds) {
    payouts.push({ orderId: refund.orderId, cents: refund.cents, reference: provider(refund), paidAt: now });
  }
  return refunds.length;
}

export const payoutsFor = (orderId: string): Payout[] => payouts.filter((p) => p.orderId === orderId);

export interface PayoutDay {
  day: string;
  payouts: number;
  cents: number;
}

/** Payouts per UTC day, oldest first, for the finance team's bank reconciliation. */
export function payoutsByDay(): PayoutDay[] {
  const days = new Map<string, PayoutDay>();
  for (const payout of payouts) {
    const day = payout.paidAt.toISOString().slice(0, 10);
    const row = days.get(day) ?? { day, payouts: 0, cents: 0 };
    row.payouts++;
    row.cents += payout.cents;
    days.set(day, row);
  }
  return [...days.values()].sort((a, b) => a.day.localeCompare(b.day));
}
