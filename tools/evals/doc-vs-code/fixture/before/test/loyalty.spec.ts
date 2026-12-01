import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setStock } from '../src/inventory.ts';
import { creditShippedOrders } from '../src/loyalty/earning.ts';
import { history, pointsOf } from '../src/loyalty/ledger.ts';
import { createOrder } from '../src/orders/create.ts';
import { markShipped } from '../src/orders/lifecycle.ts';
import { handlePaymentEvent } from '../src/payments.ts';
import type { NewLine } from '../src/types.ts';

const now = new Date('2026-01-30T13:00:00Z');
for (const sku of ['UMB-14', 'KEY-13']) setStock(sku, 50);

let count = 0;
function shippedOrder(email: string, lines: NewLine[]): void {
  count++;
  const order = createOrder(
    {
      idempotencyKey: `loyalty-${count}`,
      email,
      country: 'DE',
      address: { name: 'Kai Lorenz', street: 'Ufer 3', postcode: '24103', city: 'Kiel' },
      lines,
    },
    now,
  );
  handlePaymentEvent({ id: `loyalty-pay-${count}`, type: 'captured', orderId: order.id }, now);
  markShipped(order.id, `JJD-L${count}`, now);
}

test('a shipped order earns a point per euro', () => {
  shippedOrder('kai@example.com', [{ sku: 'UMB-14', quantity: 1 }]);
  assert.equal(pointsOf('kai@example.com'), 0);
  creditShippedOrders(now);
  assert.equal(pointsOf('kai@example.com'), 34);
  creditShippedOrders(now);
  assert.equal(history('kai@example.com').length, 1);
});

test('points add up across orders', () => {
  shippedOrder('collector@example.com', [{ sku: 'KEY-13', quantity: 2 }]);
  shippedOrder('collector@example.com', [{ sku: 'UMB-14', quantity: 2 }]);
  creditShippedOrders(now);
  assert.equal(pointsOf('collector@example.com'), 16 + 59);
});
