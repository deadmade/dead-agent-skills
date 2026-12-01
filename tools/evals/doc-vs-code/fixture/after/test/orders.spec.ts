import { test } from 'node:test';
import assert from 'node:assert/strict';
import { entriesFor } from '../src/audit.ts';
import { available, setStock } from '../src/inventory.ts';
import { cancelOrder, createOrder, type NewOrder, OrderError, payOrder } from '../src/orders.ts';

const now = new Date('2026-01-20T12:00:00Z');
for (const sku of ['MUG-01', 'TEE-02', 'CAP-03']) setStock(sku, 1000);

let count = 0;
function newOrder(changes: Partial<NewOrder> = {}): NewOrder {
  count++;
  return {
    idempotencyKey: `key-${count}`,
    email: `buyer${count}@example.com`,
    country: 'DE',
    lines: [{ sku: 'MUG-01', quantity: 1 }],
    ...changes,
  };
}

test('an order ID is ORD- and eight hex digits', () => {
  assert.match(createOrder(newOrder(), now).id, /^ORD-[0-9A-F]{8}$/);
});

test('the same idempotency key returns the first order', () => {
  const first = createOrder(newOrder({ idempotencyKey: 'repeat' }), now);
  const again = createOrder(newOrder({ idempotencyKey: 'repeat', lines: [{ sku: 'TEE-02', quantity: 2 }] }), now);
  assert.equal(again, first);
});

test('payment charges the subtotal less the discount plus shipping', () => {
  const order = createOrder(newOrder({ lines: [{ sku: 'TEE-02', quantity: 2 }], discountCode: 'SPRING10' }), now);
  assert.equal(payOrder(order.id, now), 4980 - 498 + 490);
});

test('cancelling an order puts its stock back', () => {
  setStock('CAP-03', 10);
  const order = createOrder(newOrder({ lines: [{ sku: 'CAP-03', quantity: 3 }] }), now);
  assert.equal(available('CAP-03'), 7);
  cancelOrder(order.id, 'customer', now);
  assert.equal(available('CAP-03'), 10);
});

test('creating, paying and cancelling are audited', () => {
  const paid = createOrder(newOrder(), now);
  payOrder(paid.id, now);
  assert.deepEqual(
    entriesFor(paid.id).map((e) => e.status),
    ['pending', 'paid'],
  );
  const cancelled = createOrder(newOrder(), now);
  cancelOrder(cancelled.id, 'support', now);
  assert.deepEqual(
    entriesFor(cancelled.id).map((e) => [e.status, e.actor]),
    [
      ['pending', cancelled.customerEmail],
      ['cancelled', 'support'],
    ],
  );
});

test('a customer can hold five unpaid orders, not six', () => {
  const email = 'busy@example.com';
  for (let i = 0; i < 5; i++) createOrder(newOrder({ email }), now);
  assert.throws(() => createOrder(newOrder({ email }), now), OrderError);
});
