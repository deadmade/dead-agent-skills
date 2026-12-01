import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setStock } from '../src/inventory.ts';
import { accountingExport, accountingRows, vatSummary } from '../src/invoicing/accounting-export.ts';
import { myInvoices } from '../src/invoicing/download.ts';
import { issueInvoices } from '../src/invoicing/invoices.ts';
import { createOrder } from '../src/orders/create.ts';
import { payOrder } from '../src/orders/lifecycle.ts';
import type { Order } from '../src/types.ts';

const now = new Date('2026-01-09T14:00:00Z');
setStock('BTL-10', 40);

let count = 0;
function paidOrder(country: string, quantity: number): Order {
  count++;
  const order = createOrder(
    {
      idempotencyKey: `accounting-${count}`,
      email: `books${count}@example.com`,
      country,
      address: { name: 'Hans Ott', street: 'Platz 2', postcode: '1100', city: 'Wien' },
      lines: [{ sku: 'BTL-10', quantity }],
    },
    now,
  );
  payOrder(order.id, now);
  return order;
}

test('the monthly export lists the month’s invoices with their VAT', () => {
  const german = paidOrder('DE', 3);
  const austrian = paidOrder('AT', 1);
  issueInvoices(now);
  const rows = accountingRows(2026, 1);
  assert.deepEqual(
    rows.map((r) => [r.orderId, r.country, r.net + r.vat === r.gross]),
    [
      [german.id, 'DE', true],
      [austrian.id, 'AT', true],
    ],
  );
  assert.equal(rows[0].gross, 3 * 17_90);
  assert.equal(rows[1].gross, 17_90 + 4_90);
  assert.deepEqual(accountingRows(2026, 2), []);
});

test('the export is CSV with euros', () => {
  const csv = accountingExport(2026, 1).split('\n');
  assert.equal(csv[0], 'document,date,order,country,net,vat,gross');
  assert.match(csv[1], /^INV-2026-\d{5},2026-01-09,ORD-[0-9A-F]{8},DE,45\.13 EUR,8\.57 EUR,53\.70 EUR$/);
});

test('the VAT summary adds up each country', () => {
  const summary = vatSummary(2026, 1);
  assert.deepEqual(
    summary.map((s) => [s.country, s.rate, s.documents]),
    [
      ['AT', 2000, 1],
      ['DE', 1900, 1],
    ],
  );
});

test('a month outside 1 to 12 is refused', () => {
  assert.throws(() => accountingRows(2026, 13), RangeError);
});

test('a customer sees their own invoices', () => {
  const order = paidOrder('DE', 2);
  assert.deepEqual(myInvoices(order.customerEmail), []);
  issueInvoices(now);
  assert.deepEqual(
    myInvoices(order.customerEmail).map((i) => [i.orderId, i.gross]),
    [[order.id, 2 * 17_90 + 4_90]],
  );
});
