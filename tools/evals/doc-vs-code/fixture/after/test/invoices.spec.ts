import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setStock } from '../src/inventory.ts';
import { downloadInvoice } from '../src/invoicing/download.ts';
import { invoiceFor, issueInvoices } from '../src/invoicing/invoices.ts';
import { parseNumber } from '../src/invoicing/numbering.ts';
import { createOrder } from '../src/orders/create.ts';
import { payOrder } from '../src/orders/lifecycle.ts';
import type { NewLine, Order } from '../src/types.ts';

const now = new Date('2026-01-28T11:00:00Z');
for (const sku of ['PEN-06', 'CAP-03', 'HOO-08']) setStock(sku, 200);

let count = 0;
function paidOrder(country: string, lines: NewLine[], at = now): Order {
  count++;
  const order = createOrder(
    {
      idempotencyKey: `invoices-${count}`,
      email: `buyer${count}@invoices.example`,
      country,
      address: { name: 'Max Frei', street: 'Seeweg 1', postcode: '8002', city: 'Zürich' },
      lines,
    },
    at,
  );
  payOrder(order.id, at);
  return order;
}

test('a paid order gets an invoice', () => {
  const order = paidOrder('DE', [{ sku: 'CAP-03', quantity: 1 }]);
  assert.equal(invoiceFor(order.id), undefined);
  issueInvoices(now);
  const invoice = invoiceFor(order.id);
  assert.ok(invoice);
  assert.equal(invoice.gross, 19_90 + 4_90);
  assert.match(downloadInvoice(order.customerEmail, order.id).text, /Rechnung/);
});

test('invoice numbers count up within a year', () => {
  const orders = [1, 2, 3].map(() => paidOrder('DE', [{ sku: 'PEN-06', quantity: 2 }]));
  issueInvoices(now);
  const counts = orders.map((o) => parseNumber(invoiceFor(o.id)!.number)!);
  assert.deepEqual(
    counts.map((c) => c.year),
    [2026, 2026, 2026],
  );
  assert.deepEqual(
    counts.map((c) => c.count - counts[0].count),
    [0, 1, 2],
  );
});

test('the count starts again in a new year', () => {
  const january = new Date('2027-01-02T08:00:00Z');
  const order = paidOrder('DE', [{ sku: 'PEN-06', quantity: 1 }], january);
  issueInvoices(january);
  assert.equal(invoiceFor(order.id)?.number, 'INV-2027-00001');
});

test('VAT is included in the price', () => {
  const order = paidOrder('DE', [{ sku: 'HOO-08', quantity: 2 }]);
  issueInvoices(now);
  const invoice = invoiceFor(order.id)!;
  assert.equal(invoice.gross, 99_80);
  assert.equal(invoice.vat.goods, 15_93);
  assert.equal(invoice.vat.shipping, 0);
});

test('shipping is taxed like the goods', () => {
  const order = paidOrder('DE', [{ sku: 'CAP-03', quantity: 1 }]);
  issueInvoices(now);
  const { vat } = invoiceFor(order.id)!;
  assert.equal(vat.rate, 1900);
  assert.equal(vat.shipping, 78);
  assert.equal(vat.total, vat.goods + vat.shipping);
});

test('a Swiss invoice carries Swiss VAT', () => {
  const order = paidOrder('CH', [{ sku: 'CAP-03', quantity: 2 }]);
  issueInvoices(now);
  const invoice = invoiceFor(order.id)!;
  assert.equal(invoice.vat.rate, 810);
  assert.ok(invoice.vat.total > 0);
  assert.match(downloadInvoice(order.customerEmail, order.id).text, /enthaltene MwSt\. 8\.1 %/);
});
