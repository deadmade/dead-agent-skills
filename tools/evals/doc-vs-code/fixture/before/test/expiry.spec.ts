import { test } from 'node:test';
import assert from 'node:assert/strict';
import { expireUnpaid } from '../src/expiry.ts';
import { setStock } from '../src/inventory.ts';
import { createOrder, getOrder, payOrder } from '../src/orders.ts';

const created = new Date('2026-01-20T12:00:00Z');
const minutesLater = (minutes: number) => new Date(created.getTime() + minutes * 60_000);
setStock('MUG-01', 10);

test('an unpaid order expires 30 minutes after it was created', () => {
  const lines = [{ sku: 'MUG-01', quantity: 1 }];
  const order = createOrder({ idempotencyKey: 'expiry-1', email: 'late@example.com', country: 'AT', lines }, created);
  assert.deepEqual(expireUnpaid(minutesLater(29)), []);
  assert.deepEqual(expireUnpaid(minutesLater(30)), [order.id]);
  assert.equal(getOrder(order.id).status, 'expired');
});

test('a paid order does not expire', () => {
  const lines = [{ sku: 'MUG-01', quantity: 1 }];
  const order = createOrder({ idempotencyKey: 'expiry-2', email: 'quick@example.com', country: 'AT', lines }, created);
  payOrder(order.id, created);
  assert.deepEqual(expireUnpaid(minutesLater(60)), []);
  assert.equal(getOrder(order.id).status, 'paid');
});
