// Addresses that asked for no more marketing mail.
import { customerKey } from '../customers.ts';

// When each address asked, by customer key.
const suppressed = new Map<string, Date>();

export function suppress(email: string, now: Date): void {
  const key = customerKey(email);
  if (!suppressed.has(key)) suppressed.set(key, now);
}

export function unsuppress(email: string): void {
  suppressed.delete(customerKey(email));
}

export const isSuppressed = (email: string): boolean => suppressed.has(customerKey(email));

/** When the address asked, or undefined. */
export const suppressedSince = (email: string): Date | undefined => suppressed.get(customerKey(email));

/** Every suppressed key, for the newsletter provider's export. */
export const suppressedKeys = (): string[] => [...suppressed.keys()].sort();
