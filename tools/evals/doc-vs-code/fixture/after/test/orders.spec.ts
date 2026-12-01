import { test } from 'node:test';
import assert from 'node:assert/strict';
import { entriesFor } from '../src/audit.ts';
import { priceOf } from '../src/catalogue/catalogue.ts';
import { MINUTE } from '../src/clock.ts';
import { expireOverdue } from '../src/expiry.ts';
import { available, setStock } from '../src/inventory.ts';
import { createOrder } from '../src/orders/create.ts';
import { cancelOrder, markShipped, payOrder } from '../src/orders/lifecycle.ts';
import { getOrder } from '../src/store.ts';
import type { NewOrder } from '../src/types.ts';

const now = new Date('2026-01-20T12:00:00Z');
for (const sku of ['MUG-01', 'TEE-02', 'BAG-04']) setStock(sku, 1000);

let count = 0;
function newOrder(changes: Partial<NewOrder> = {}): NewOrder {
  count++;
  return {
    idempotencyKey: `orders-${count}`,
    email: `buyer${count}@example.com`,
    country: 'DE',
    address: { name: 'Lea Busch', street: 'Lindenstr. 4', postcode: '50674', city: 'Köln' },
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

test('each line records its catalogue price', () => {
  const order = createOrder(
    newOrder({
      lines: [
        { sku: 'MUG-01', quantity: 2 },
        { sku: 'TEE-02', quantity: 1 },
      ],
    }),
    now,
  );
  assert.deepEqual(
    order.lines.map((l) => [l.sku, l.unitCents]),
    [
      ['MUG-01', priceOf('MUG-01')],
      ['TEE-02', priceOf('TEE-02')],
    ],
  );
});

test('cancelling an order gives its stock back', () => {
  setStock('CAP-03', 10);
  const order = createOrder(newOrder({ lines: [{ sku: 'CAP-03', quantity: 3 }] }), now);
  assert.equal(available('CAP-03'), 7);
  cancelOrder(order.id, 'customer', now);
  assert.equal(available('CAP-03'), 10);
});

test('an expired order gives its stock back', () => {
  setStock('NTB-07', 5);
  const order = createOrder(newOrder({ lines: [{ sku: 'NTB-07', quantity: 2 }] }), now);
  expireOverdue(new Date(now.getTime() + 31 * MINUTE));
  assert.equal(getOrder(order.id).status, 'expired');
  assert.equal(available('NTB-07'), 5);
});

test('status changes are audited', () => {
  const later = new Date(now.getTime() + MINUTE);
  const shipped = createOrder(newOrder({ email: 'audit@example.com' }), later);
  payOrder(shipped.id, later);
  markShipped(shipped.id, 'JJD000123', later);
  assert.deepEqual(
    entriesFor(shipped.id).map((e) => [e.from, e.to]),
    [
      [null, 'pending'],
      ['pending', 'paid'],
      ['paid', 'shipped'],
    ],
  );
  const cancelled = createOrder(newOrder({ email: 'audit@example.com' }), later);
  cancelOrder(cancelled.id, 'support', later);
  assert.deepEqual(
    entriesFor(cancelled.id).map((e) => [e.to, e.actor]),
    [
      ['pending', 'audit@example.com'],
      ['cancelled', 'support'],
    ],
  );
});
