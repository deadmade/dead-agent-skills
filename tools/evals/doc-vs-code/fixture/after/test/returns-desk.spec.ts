import { test } from 'node:test';
import assert from 'node:assert/strict';
import { handleCarrierEvent } from '../src/carrier/carrier-webhook.ts';
import { DAY } from '../src/clock.ts';
import { available, setStock } from '../src/inventory.ts';
import { createOrder } from '../src/orders/create.ts';
import { markShipped, payOrder } from '../src/orders/lifecycle.ts';
import { pendingRefunds } from '../src/refunds.ts';
import { requestReturn } from '../src/returns.ts';
import type { NewOrder, Order } from '../src/types.ts';
import { receiveReturn } from '../src/warehouse/returns-desk.ts';

const delivered = new Date('2026-01-12T15:00:00Z');
const later = new Date(delivered.getTime() + 5 * DAY);
for (const sku of ['BTL-10', 'PST-12', 'UMB-14']) setStock(sku, 50);

let count = 0;
function deliveredOrder(lines: NewOrder['lines'], discountCode?: string): Order {
  count++;
  const placed = new Date(delivered.getTime() - 2 * DAY);
  const order = createOrder(
    {
      idempotencyKey: `desk-${count}`,
      email: `desk${count}@example.com`,
      country: 'AT',
      address: { name: 'Lena Moser', street: 'Domgasse 2', postcode: '5020', city: 'Salzburg' },
      lines,
      discountCode,
    },
    placed,
  );
  payOrder(order.id, placed);
  markShipped(order.id, `AT${count}`, placed);
  handleCarrierEvent({ type: 'delivered', orderId: order.id, at: delivered.toISOString() }, delivered);
  return order;
}

test('a returned parcel in good condition goes back on the shelf', () => {
  const order = deliveredOrder([{ sku: 'BTL-10', quantity: 3 }]);
  const request = requestReturn(order.id, [{ sku: 'BTL-10', quantity: 2 }], 'wrong colour', later);
  const before = available('BTL-10');
  receiveReturn(request.id, [{ sku: 'BTL-10', resellable: 2, damaged: 0 }], 'lea', later);
  assert.equal(available('BTL-10'), before + 2);
});

test('a damaged item is not put back', () => {
  const order = deliveredOrder([{ sku: 'PST-12', quantity: 1 }]);
  const request = requestReturn(order.id, [{ sku: 'PST-12', quantity: 1 }], 'creased', later);
  const before = available('PST-12');
  receiveReturn(request.id, [{ sku: 'PST-12', resellable: 0, damaged: 1 }], 'lea', later);
  assert.equal(available('PST-12'), before);
});

test("a return is refunded at the order's price less the discount", () => {
  const order = deliveredOrder([{ sku: 'UMB-14', quantity: 2 }], 'SPRING10');
  const request = requestReturn(order.id, [{ sku: 'UMB-14', quantity: 1 }], 'one is enough', later);
  const note = receiveReturn(request.id, [{ sku: 'UMB-14', resellable: 1, damaged: 0 }], 'lea', later);
  assert.equal(note.cents, 26_91);
  assert.deepEqual(
    pendingRefunds()
      .filter((r) => r.orderId === order.id)
      .map((r) => r.cents),
    [26_91],
  );
});

test('a full return refunds the shipping too', () => {
  const order = deliveredOrder([{ sku: 'BTL-10', quantity: 1 }]);
  const request = requestReturn(order.id, [{ sku: 'BTL-10', quantity: 1 }], 'leaks', later);
  const note = receiveReturn(request.id, [{ sku: 'BTL-10', resellable: 0, damaged: 1 }], 'lea', later);
  assert.equal(note.cents, 17_90 + 4_90);
});
