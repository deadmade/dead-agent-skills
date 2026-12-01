import { test } from 'node:test';
import assert from 'node:assert/strict';
import { handleCarrierEvent } from '../src/carrier/carrier-webhook.ts';
import { setStock } from '../src/inventory.ts';
import { createOrder } from '../src/orders/create.ts';
import { markShipped, payOrder } from '../src/orders/lifecycle.ts';
import { eraseCustomer } from '../src/privacy/erasure.ts';
import { runRetention } from '../src/privacy/retention.ts';
import { getOrder } from '../src/store.ts';
import { addNote, notesFor } from '../src/support.ts';
import type { Order } from '../src/types.ts';

const placed = new Date('2026-01-05T10:00:00Z');
setStock('PIN-11', 100);

let count = 0;
function deliveredOrder(email: string): Order {
  count++;
  const order = createOrder(
    {
      idempotencyKey: `privacy-${count}`,
      email,
      country: 'DE',
      address: { name: 'Rita Sommer', street: 'Wiesenweg 9', postcode: '79098', city: 'Freiburg' },
      lines: [{ sku: 'PIN-11', quantity: 1 }],
    },
    placed,
  );
  payOrder(order.id, placed);
  markShipped(order.id, `JJD-P${count}`, placed);
  handleCarrierEvent({ type: 'delivered', orderId: order.id, at: '2026-01-07T12:00:00Z' }, placed);
  return order;
}

test('an old delivery address is anonymised', () => {
  const order = deliveredOrder('rita@example.com');
  runRetention(new Date('2029-01-06T12:00:00Z'));
  assert.equal(getOrder(order.id).address.name, 'Rita Sommer');
  runRetention(new Date('2029-01-08T00:00:00Z'));
  assert.equal(getOrder(order.id).address.name, '');
  assert.equal(getOrder(order.id).address.street, '');
});

test("a forgotten customer's orders lose their address", () => {
  const order = deliveredOrder('forget-me@example.com');
  eraseCustomer('jon', 'forget-me@example.com', placed);
  assert.deepEqual(getOrder(order.id).address, { name: '', street: '', postcode: '', city: '' });
});

test('old support notes are deleted', () => {
  const order = deliveredOrder('chatty@example.com');
  addNote(order.id, 'jon', 'asked about the delivery date', new Date('2026-01-06T09:00:00Z'));
  runRetention(new Date('2028-01-06T08:00:00Z'));
  assert.equal(notesFor(order.id).length, 1);
  runRetention(new Date('2028-01-06T10:00:00Z'));
  assert.equal(notesFor(order.id).length, 0);
});
