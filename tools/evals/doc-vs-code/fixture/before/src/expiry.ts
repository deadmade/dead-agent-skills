import { release } from './inventory.ts';
import { orders, setStatus } from './orders.ts';

export const UNPAID_TTL_MS = 30 * 60_000;

// Run every minute by the scheduler. Returns the IDs of the orders it expired.
export function expireUnpaid(now: Date): string[] {
  const expired: string[] = [];
  for (const order of orders.values()) {
    if (order.status !== 'pending' || now.getTime() - order.createdAt.getTime() < UNPAID_TTL_MS) continue;
    for (const line of order.lines) release(line.sku, line.quantity);
    setStatus(order, 'expired', 'system', now);
    expired.push(order.id);
  }
  return expired;
}
