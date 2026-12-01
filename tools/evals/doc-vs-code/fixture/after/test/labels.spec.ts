import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setStock } from '../src/inventory.ts';
import { createOrder } from '../src/orders/create.ts';
import { payOrder } from '../src/orders/lifecycle.ts';
import type { Order } from '../src/types.ts';
import { customsDeclaration, customsFormText } from '../src/warehouse/customs.ts';
import { addressLabel, carrierFor, packingSlip, returnLabel } from '../src/warehouse/labels.ts';
import { packOrder } from '../src/warehouse/packing.ts';

const now = new Date('2026-01-18T10:00:00Z');
for (const sku of ['CAP-03', 'BAG-04']) setStock(sku, 30);

let count = 0;
function paidOrder(country: string, city: string): Order {
  count++;
  const order = createOrder(
    {
      idempotencyKey: `labels-${count}`,
      email: `label${count}@example.com`,
      country,
      address: { name: 'Vera Kunz', street: 'Rosenweg 14', postcode: '4051', city },
      lines: [
        { sku: 'CAP-03', quantity: 2 },
        { sku: 'BAG-04', quantity: 1 },
      ],
    },
    now,
  );
  payOrder(order.id, now);
  return order;
}

test('an address label names the customer, the carrier and the box', () => {
  const order = paidOrder('AT', 'Linz');
  const [box] = packOrder(order);
  const label = addressLabel(order, box, 1, 1);
  assert.match(label, /\| Vera Kunz +\|/);
  assert.match(label, /ÖSTERREICH/);
  assert.match(label, new RegExp(`${order.id}  box 1 of 1`));
  assert.equal(carrierFor('AT'), 'DHL');
});

test('a packing slip lists what the box holds', () => {
  const order = paidOrder('DE', 'Bonn');
  const [box] = packOrder(order);
  assert.deepEqual(packingSlip(order, box, 1, 1).split('\n').slice(2, 4), [
    '  2 × Cap (CAP-03)',
    '  1 × Tote bag (BAG-04)',
  ]);
});

test('the customs form lists every item with its tariff number', () => {
  const order = paidOrder('CH', 'Basel');
  const [box] = packOrder(order);
  const text = customsFormText(customsDeclaration(order, box));
  assert.match(text, /2 × Cap +6505 00  39\.80 EUR/);
  assert.match(text, /Total value: 49\.70 EUR/);
});

test('a return label goes to the warehouse', () => {
  const order = paidOrder('DE', 'Mainz');
  const label = returnLabel(order, 'RET-00ab12');
  assert.match(label, /Retouren/);
  assert.match(label, /RET-00ab12/);
  assert.match(label, /From: Vera Kunz, Rosenweg 14, 4051 Mainz/);
});
