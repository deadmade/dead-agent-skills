import { test } from 'node:test';
import assert from 'node:assert/strict';
import { handleCarrierEvent } from '../src/carrier/carrier-webhook.ts';
import { DAY } from '../src/clock.ts';
import { OrderError } from '../src/errors.ts';
import { setStock } from '../src/inventory.ts';
import { createOrder } from '../src/orders/create.ts';
import { markShipped, payOrder } from '../src/orders/lifecycle.ts';
import { findReturn, requestReturn } from '../src/returns.ts';
import type { NewLine, Order } from '../src/types.ts';

const delivered = new Date('2026-01-10T12:00:00Z');
const after = (days: number): Date => new Date(delivered.getTime() + days * DAY);
for (const sku of ['MUG-01', 'CAP-03', 'SOC-09']) setStock(sku, 100);

let count = 0;
function deliveredOrder(lines: NewLine[]): Order {
  count++;
  const placed = new Date(delivered.getTime() - 3 * DAY);
  const order = createOrder(
    {
      idempotencyKey: `returns-${count}`,
      email: `returner${count}@example.com`,
      country: 'DE',
      address: { name: 'Ole Brandt', street: 'Hafenstr. 8', postcode: '28195', city: 'Bremen' },
      lines,
    },
    placed,
  );
  payOrder(order.id, placed);
  markShipped(order.id, `JJD10${count}`, placed);
  handleCarrierEvent({ type: 'delivered', orderId: order.id, at: delivered.toISOString() }, delivered);
  return order;
}

test("a delivered order's items can be sent back", () => {
  const order = deliveredOrder([{ sku: 'CAP-03', quantity: 2 }]);
  const request = requestReturn(order.id, [{ sku: 'CAP-03', quantity: 1 }], ' too small ', after(3));
  assert.equal(findReturn(request.id)?.reason, 'too small');
  assert.deepEqual(request.lines, [{ sku: 'CAP-03', quantity: 1 }]);
});

test('a return is accepted for two weeks after delivery', () => {
  const order = deliveredOrder([{ sku: 'MUG-01', quantity: 2 }]);
  assert.doesNotThrow(() => requestReturn(order.id, [{ sku: 'MUG-01', quantity: 1 }], 'chipped', after(14)));
  assert.throws(() => requestReturn(order.id, [{ sku: 'MUG-01', quantity: 1 }], 'chipped', after(15)), OrderError);
});

test("a return can't take more than was ordered", () => {
  const order = deliveredOrder([{ sku: 'MUG-01', quantity: 1 }]);
  assert.throws(() => requestReturn(order.id, [{ sku: 'MUG-01', quantity: 2 }], 'two broke', after(1)), OrderError);
  assert.throws(() => requestReturn(order.id, [{ sku: 'CAP-03', quantity: 1 }], 'not ordered', after(1)), OrderError);
});

test('socks are not taken back', () => {
  const order = deliveredOrder([
    { sku: 'SOC-09', quantity: 2 },
    { sku: 'CAP-03', quantity: 1 },
  ]);
  assert.throws(() => requestReturn(order.id, [{ sku: 'SOC-09', quantity: 1 }], 'too tight', after(2)), /SOC-09/);
  assert.doesNotThrow(() => requestReturn(order.id, [{ sku: 'CAP-03', quantity: 1 }], 'too tight', after(2)));
});

test('a return ID is RET- and six hex digits', () => {
  const order = deliveredOrder([{ sku: 'MUG-01', quantity: 3 }]);
  for (let i = 0; i < 3; i++) {
    assert.match(requestReturn(order.id, [{ sku: 'MUG-01', quantity: 1 }], 'gift', after(2)).id, /^RET-[0-9a-f]{6}$/);
  }
});
