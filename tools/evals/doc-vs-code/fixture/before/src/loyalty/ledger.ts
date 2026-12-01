// Loyalty points.
import { writeCsv } from '../csv.ts';
import { normaliseEmail } from '../customers.ts';

export interface LedgerEntry {
  points: number;
  reason: string;
  at: Date;
}

// Balances by customer.
const accounts = new Map<string, LedgerEntry[]>();

const keyOf = (email: string): string => normaliseEmail(email);

/** Adds points to a customer's balance. */
export function credit(email: string, points: number, reason: string, at: Date): void {
  if (!Number.isInteger(points) || points < 0) throw new RangeError(`${points} is not a number of points`);
  const key = keyOf(email);
  let entries = accounts.get(key);
  if (!entries) {
    entries = [];
    accounts.set(key, entries);
  }
  entries.push({ points, reason, at });
}

/** A customer's balance in points. */
export const pointsOf = (email: string): number => history(email).reduce((sum, e) => sum + e.points, 0);

/** A customer's entries, oldest first. */
export const history = (email: string): LedgerEntry[] =>
  (accounts.get(keyOf(email)) ?? []).map((e) => ({ ...e })).sort((a, b) => a.at.getTime() - b.at.getTime());

/** The customers with the most points, for the yearly thank-you campaign. */
export function topCustomers(count: number): { email: string; points: number }[] {
  return [...accounts.entries()]
    .map(([email, entries]) => ({ email, points: entries.reduce((sum, e) => sum + e.points, 0) }))
    .sort((a, b) => b.points - a.points || a.email.localeCompare(b.email))
    .slice(0, count);
}

/** The top customers as CSV, for the campaign tool. */
export const topCustomersCsv = (count: number): string => writeCsv(['email', 'points'], topCustomers(count));
