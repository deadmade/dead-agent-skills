import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setStock } from '../src/inventory.ts';
import { createOrder } from '../src/orders/create.ts';
import { payOrder } from '../src/orders/lifecycle.ts';
import { breakdown } from '../src/pricing.ts';

const now = new Date('2026-01-24T10:00:00Z');
setStock('HOO-08', 20);
setStock('SOC-09', 20);

test('the charge is the goods less the discount plus shipping', () => {
  const order = createOrder(
    {
      idempotencyKey: 'pricing-1',
      email: 'warm@example.com',
      country: 'DE',
      address: { name: 'Tim Roth', street: 'Am Markt 2', postcode: '04109', city: 'Leipzig' },
      lines: [{ sku: 'SOC-09', quantity: 3 }],
      discountCode: 'WELCOME5',
    },
    now,
  );
  assert.deepEqual(breakdown(order), { goods: 26_70, discount: 1_34, shipping: 4_90, total: 30_26 });
  assert.equal(payOrder(order.id, now), 30_26);
});

test('a large order ships free', () => {
  const order = createOrder(
    {
      idempotencyKey: 'pricing-2',
      email: 'cosy@example.com',
      country: 'AT',
      address: { name: 'Eva Huber', street: 'Ring 7', postcode: '1010', city: 'Wien' },
      lines: [{ sku: 'HOO-08', quantity: 2 }],
    },
    now,
  );
  assert.equal(payOrder(order.id, now), 99_80);
});
