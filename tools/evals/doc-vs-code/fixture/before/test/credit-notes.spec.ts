import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setStock } from '../src/inventory.ts';
import { creditNotesFor, issueCreditNotes } from '../src/invoicing/credit-notes.ts';
import { invoiceFor, issueInvoices } from '../src/invoicing/invoices.ts';
import { createOrder } from '../src/orders/create.ts';
import { cancelOrder, payOrder } from '../src/orders/lifecycle.ts';

const paid = new Date('2026-01-29T10:00:00Z');
const cancelled = new Date('2026-01-29T16:00:00Z');
setStock('TEE-02', 20);

test('a cancelled paid order gets a credit note for its invoice', () => {
  const order = createOrder(
    {
      idempotencyKey: 'credit-1',
      email: 'regret@example.com',
      country: 'AT',
      address: { name: 'Toni Berger', street: 'Lend 4', postcode: '8020', city: 'Graz' },
      lines: [{ sku: 'TEE-02', quantity: 3 }],
    },
    paid,
  );
  payOrder(order.id, paid);
  issueInvoices(paid);
  const invoice = invoiceFor(order.id)!;
  cancelOrder(order.id, 'customer', cancelled);
  issueCreditNotes(cancelled);
  issueCreditNotes(cancelled);
  const notes = creditNotesFor(order.id);
  assert.equal(notes.length, 1);
  assert.equal(notes[0].invoiceNumber, invoice.number);
  assert.equal(notes[0].cents, invoice.gross);
  assert.match(notes[0].number, /^CN-2026-\d{5}$/);
});
