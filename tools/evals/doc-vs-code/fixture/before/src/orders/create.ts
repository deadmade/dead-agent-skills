import { priceOf } from '../catalogue/catalogue.ts';
import { customerKey, normaliseEmail } from '../customers.ts';
import { discountPercent } from '../discounts.ts';
import { placeHold, releaseHold } from '../holds.ts';
import { remember, replay } from '../idempotency.ts';
import { newOrderId } from '../ids.ts';
import { checkRateLimit } from '../rate-limit.ts';
import { checkCountry } from '../shipping/shipping.ts';
import { findOrder, insert } from '../store.ts';
import type { NewOrder, Order } from '../types.ts';
import { assertUnpaidRoom } from '../unpaid.ts';
import { validateLines } from '../validation.ts';

function freshId(): string {
  let id = newOrderId();
  while (findOrder(id)) id = newOrderId();
  return id;
}

/** Checks a new order from the checkout, holds its stock and stores it. */
export function createOrder(input: NewOrder, now: Date): Order {
  const earlier = replay(input.idempotencyKey);
  if (earlier) return earlier;

  validateLines(input.lines);
  checkCountry(input.country);
  const key = customerKey(input.email);
  checkRateLimit(key, now);
  assertUnpaidRoom(key);

  const order: Order = {
    id: freshId(),
    customerEmail: normaliseEmail(input.email),
    country: input.country,
    address: { ...input.address },
    lines: input.lines.map(({ sku, quantity }) => ({ sku, quantity, unitCents: priceOf(sku) })),
    discountPercent: discountPercent(input.discountCode),
    status: 'pending',
    createdAt: now,
    declinedAt: [],
  };

  try {
    placeHold(order.id, order.lines);
  } catch (err) {
    releaseHold(order.id);
    throw err;
  }
  insert(order, key, now);
  remember(input.idempotencyKey, order.id);
  return order;
}
