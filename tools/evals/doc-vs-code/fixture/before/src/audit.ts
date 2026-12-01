export interface AuditEntry {
  orderId: string;
  status: string;
  actor: string;
  at: Date;
}

const entries: AuditEntry[] = [];

export function record(orderId: string, status: string, actor: string, at: Date): void {
  entries.push({ orderId, status, actor, at });
}

export function entriesFor(orderId: string): AuditEntry[] {
  return entries.filter((e) => e.orderId === orderId);
}
