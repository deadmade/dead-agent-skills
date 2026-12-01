import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setStock } from '../src/inventory.ts';
import { createOrder } from '../src/orders/create.ts';
import { payOrder } from '../src/orders/lifecycle.ts';
import type { NewLine, Order } from '../src/types.ts';
import { packOrder } from '../src/warehouse/packing.ts';
import { pickDay, pickListFor } from '../src/warehouse/pick-list.ts';

for (const sku of ['HOO-08', 'BTL-10', 'MUG-01', 'TEE-02', 'STK-05', 'PIN-11']) setStock(sku, 500);

let count = 0;
function paidOrder(paidAt: string, lines: NewLine[], country = 'DE'): Order {
  count++;
  const at = new Date(paidAt);
  const order = createOrder(
    {
      idempotencyKey: `warehouse-${count}`,
      email: `picker${count}@example.com`,
      country,
      address: { name: 'Jan Vogel', street: 'Marktgasse 10', postcode: '3011', city: 'Bern' },
      lines,
    },
    at,
  );
  payOrder(order.id, at);
  return order;
}

test('an order paid in the morning is picked that day', () => {
  const order = paidOrder('2026-01-13T08:15:00Z', [{ sku: 'MUG-01', quantity: 1 }]);
  assert.equal(pickDay(order), '2026-01-13');
  assert.ok(pickListFor('2026-01-13').orderIds.includes(order.id));
});

test('an order paid in the evening waits for the next day', () => {
  const order = paidOrder('2026-01-13T17:40:00Z', [{ sku: 'TEE-02', quantity: 1 }]);
  assert.equal(pickDay(order), '2026-01-14');
  assert.ok(!pickListFor('2026-01-13').orderIds.includes(order.id));
  assert.ok(pickListFor('2026-01-14').orderIds.includes(order.id));
});

test('the pick list follows the bins', () => {
  paidOrder('2026-01-14T07:00:00Z', [
    { sku: 'STK-05', quantity: 2 },
    { sku: 'HOO-08', quantity: 1 },
    { sku: 'PIN-11', quantity: 4 },
  ]);
  const bins = pickListFor('2026-01-14').stops.map((s) => s.bin);
  assert.deepEqual(bins, [...bins].sort());
  assert.equal(bins[0], 'A-01-1');
});

test('a heavy order is split into parcels', () => {
  const order = paidOrder('2026-01-15T09:00:00Z', [
    { sku: 'HOO-08', quantity: 19 },
    { sku: 'BTL-10', quantity: 38 },
  ]);
  const boxes = packOrder(order);
  assert.deepEqual(
    boxes.map((b) => b.grams),
    [15_200, 15_200],
  );
});

test('a Swiss parcel gets a customs declaration', () => {
  const swiss = paidOrder('2026-01-16T09:00:00Z', [{ sku: 'MUG-01', quantity: 2 }], 'CH');
  const german = paidOrder('2026-01-16T09:05:00Z', [{ sku: 'MUG-01', quantity: 2 }], 'DE');
  const boxes = pickListFor('2026-01-16').boxes;
  const [swissBox] = boxes.filter((b) => b.orderId === swiss.id);
  assert.equal(swissBox.customs?.items[0].tariff, '6912 00');
  assert.equal(swissBox.customs?.cents, 25_80);
  assert.equal(boxes.find((b) => b.orderId === german.id)?.customs, undefined);
});
