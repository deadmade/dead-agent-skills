import { test } from 'node:test';
import assert from 'node:assert/strict';
import { OrderError } from '../src/errors.ts';
import { available, setStock } from '../src/inventory.ts';
import { createOrder } from '../src/orders/create.ts';

const now = new Date('2026-01-21T09:00:00Z');

test('an order for more than the stock is refused', () => {
  setStock('UMB-14', 2);
  const order = {
    idempotencyKey: 'holds-1',
    email: 'rain@example.com',
    country: 'AT',
    address: { name: 'Jonas Gruber', street: 'Hauptplatz 1', postcode: '8010', city: 'Graz' },
    lines: [{ sku: 'UMB-14', quantity: 3 }],
  };
  assert.throws(() => createOrder(order, now), OrderError);
  assert.equal(available('UMB-14'), 2);
});
