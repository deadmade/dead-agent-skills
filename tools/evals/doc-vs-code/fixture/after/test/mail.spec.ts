import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setStock } from '../src/inventory.ts';
import { subscribe, sendNewsletter, unsubscribe } from '../src/mail/newsletter.ts';
import { deliverMails, mailsTo } from '../src/mail/outbox.ts';
import { recordedMails } from '../src/mail/transport.ts';
import { sendOrderMails } from '../src/mail/triggers.ts';
import { createOrder } from '../src/orders/create.ts';
import { cancelOrder, markShipped, payOrder } from '../src/orders/lifecycle.ts';
import type { NewOrder } from '../src/types.ts';

const now = new Date('2026-01-27T09:00:00Z');
setStock('NTB-07', 100);

let count = 0;
function newOrder(email: string): NewOrder {
  count++;
  return {
    idempotencyKey: `mail-${count}`,
    email,
    country: 'DE',
    address: { name: 'Ida Schulz', street: 'Bergstr. 21', postcode: '01069', city: 'Dresden' },
    lines: [{ sku: 'NTB-07', quantity: 1 }],
  };
}

const subjects = (email: string): string[] => mailsTo(email).map((m) => m.subject.replace(/ \(ORD-\w+\)$/, ''));

test('a paid order gets its confirmation', () => {
  const order = createOrder(newOrder('ida@example.com'), now);
  payOrder(order.id, now);
  sendOrderMails(now);
  assert.deepEqual(subjects('ida@example.com'), ['Danke für deine Bestellung']);
  assert.equal(deliverMails(now), 1);
  assert.equal(recordedMails().at(-1)?.to, 'ida@example.com');
});

test('a shipped order gets its notice with the tracking code', () => {
  const order = createOrder(newOrder('ship@example.com'), now);
  payOrder(order.id, now);
  markShipped(order.id, 'JJD000777', now);
  sendOrderMails(now);
  const notice = mailsTo('ship@example.com').find((m) => m.subject.startsWith('Deine Bestellung ist unterwegs'));
  assert.ok(notice);
  assert.match(notice.body, /Sendungsnummer: JJD000777/);
});

test('a cancelled order gets a mail', () => {
  const order = createOrder(newOrder('changed-mind@example.com'), now);
  cancelOrder(order.id, 'customer', now);
  sendOrderMails(now);
  assert.deepEqual(subjects('changed-mind@example.com'), ['Deine Bestellung wurde storniert']);
});

test('an unsubscribed customer gets no newsletter', () => {
  subscribe('reader@example.com', now);
  subscribe('gone@example.com', now);
  unsubscribe('gone@example.com', now);
  assert.equal(sendNewsletter('Spring news', 'New mugs are in.', now), 1);
  assert.deepEqual(subjects('reader@example.com'), ['Spring news']);
  assert.deepEqual(subjects('gone@example.com'), []);
});

test('an unsubscribed customer still gets the confirmation', () => {
  subscribe('quiet@example.com', now);
  unsubscribe('quiet@example.com', now);
  const order = createOrder(newOrder('quiet@example.com'), now);
  payOrder(order.id, now);
  sendOrderMails(now);
  assert.deepEqual(subjects('quiet@example.com'), ['Danke für deine Bestellung']);
});
