import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MINUTE } from '../src/clock.ts';
import { OrderError } from '../src/errors.ts';
import { expireOverdue } from '../src/expiry.ts';
import { setStock } from '../src/inventory.ts';
import { createOrder } from '../src/orders/create.ts';
import { handlePaymentEvent } from '../src/payments.ts';
import { getOrder } from '../src/store.ts';
import type { NewOrder } from '../src/types.ts';

const start = new Date('2026-01-23T08:00:00Z');
const at = (minutes: number): Date => new Date(start.getTime() + minutes * MINUTE);
setStock('PEN-06', 500);

let count = 0;
function newOrder(email: string): NewOrder {
  count++;
  return {
    idempotencyKey: `unpaid-${count}`,
    email,
    country: 'CH',
    address: { name: 'Mia Keller', street: 'Bahnhofstrasse 9', postcode: '8001', city: 'Zürich' },
    lines: [{ sku: 'PEN-06', quantity: 1 }],
  };
}

test('an unpaid order expires when its payment window closes', () => {
  const order = createOrder(newOrder('slow@example.com'), start);
  expireOverdue(at(29));
  assert.equal(getOrder(order.id).status, 'pending');
  expireOverdue(at(30));
  assert.equal(getOrder(order.id).status, 'expired');
});

test('a customer can hold five unpaid orders, not six', () => {
  const email = 'busy@example.com';
  for (let i = 0; i < 5; i++) createOrder(newOrder(email), at(40));
  assert.throws(() => createOrder(newOrder(email), at(40)), OrderError);
});

test('a declined card restarts the payment window', () => {
  const order = createOrder(newOrder('retry@example.com'), at(60));
  handlePaymentEvent({ id: 'evt-decline-1', type: 'declined', orderId: order.id }, at(80));
  expireOverdue(at(90));
  assert.equal(getOrder(order.id).status, 'pending');
  expireOverdue(at(110));
  assert.equal(getOrder(order.id).status, 'expired');
});
