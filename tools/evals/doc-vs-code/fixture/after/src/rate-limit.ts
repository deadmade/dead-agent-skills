import { MINUTE } from './clock.ts';
import { RateLimitError } from './errors.ts';
import { ORDERS_PER_MINUTE } from './policy.ts';
import { Throttle } from './throttle.ts';

const perCustomer = new Throttle(ORDERS_PER_MINUTE, MINUTE);

/** Throws when the customer with this key has ordered too often. */
export function checkRateLimit(key: string, now: Date): void {
  if (!perCustomer.hit(key, now.getTime())) {
    throw new RateLimitError(`${key} has placed too many orders; try again in a minute`);
  }
}

export const pruneRateLimits = (now: Date): void => perCustomer.prune(now.getTime());
