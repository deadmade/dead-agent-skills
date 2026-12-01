import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cancelFromAccount, listMyOrders } from '../src/account/account.ts';
import { OrderError } from '../src/errors.ts';
import { setStock } from '../src/inventory.ts';
import { createOrder } from '../src/orders/create.ts';
import type { NewOrder } from '../src/types.ts';

const now = new Date('2026-01-25T18:00:00Z');
setStock('KEY-13', 50);

const newOrder = (key: string, email: string): NewOrder => ({
  idempotencyKey: key,
  email,
  country: 'DE',
  address: { name: 'Nora Lang', street: 'Kirchweg 12', postcode: '20095', city: 'Hamburg' },
  lines: [{ sku: 'KEY-13', quantity: 1 }],
});

test('a customer cancels a pending order', () => {
  const order = createOrder(newOrder('account-1', 'nora@example.com'), now);
  assert.equal(cancelFromAccount('nora@example.com', order.id, now).status, 'cancelled');
});

test('a customer can’t cancel someone else’s order', () => {
  const order = createOrder(newOrder('account-2', 'owner@example.com'), now);
  assert.throws(() => cancelFromAccount('other@example.com', order.id, now), OrderError);
  assert.equal(order.status, 'pending');
});

test('a customer sees their own orders', () => {
  createOrder(newOrder('account-3', 'list@example.com'), now);
  assert.deepEqual(
    listMyOrders('list@example.com').map((o) => o.customerEmail),
    ['list@example.com'],
  );
});
