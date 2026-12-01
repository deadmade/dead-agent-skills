import type { Status } from './types.ts';

export interface AuditEntry {
  orderId: string;
  /** null when the order was created. */
  from: Status | null;
  to: Status;
  actor: string;
  at: Date;
}

const entries: AuditEntry[] = [];

export function record(entry: AuditEntry): void {
  entries.push({ ...entry });
}

/** An order's entries, oldest first. */
export const entriesFor = (orderId: string): AuditEntry[] => entries.filter((e) => e.orderId === orderId);

export const entriesSince = (since: Date): AuditEntry[] => entries.filter((e) => e.at >= since);
