// Order search for support agents.
import { MINUTE } from './clock.ts';
import { customerKey } from './customers.ts';
import { RateLimitError } from './errors.ts';
import { parseOrderId } from './ids.ts';
import { allOrders, findOrder } from './store.ts';
import { Throttle } from './throttle.ts';
import type { Order } from './types.ts';
import { isStatus } from './types.ts';

const perAgent = new Throttle(30, MINUTE);

/**
 * Finds orders by ID, by status (`status:paid`) or by a fragment of the customer's email address.
 * Returns at most `limit` orders, newest first.
 */
export function searchOrders(agent: string, query: string, now: Date, limit = 50): Order[] {
  if (!perAgent.hit(agent, now.getTime())) throw new RateLimitError(`${agent} is searching too often`);
  const q = query.trim();
  const id = parseOrderId(q);
  if (id) {
    const order = findOrder(id);
    return order ? [order] : [];
  }
  const status = /^status:(\w+)$/.exec(q)?.[1];
  const matches =
    status !== undefined && isStatus(status)
      ? allOrders().filter((o) => o.status === status)
      : allOrders().filter((o) => customerKey(o.customerEmail).includes(q.toLowerCase()));
  return matches.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()).slice(0, limit);
}
