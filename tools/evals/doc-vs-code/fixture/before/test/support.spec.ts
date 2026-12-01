import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MINUTE } from '../src/clock.ts';
import { setStock } from '../src/inventory.ts';
import { mailsTo } from '../src/mail/outbox.ts';
import { createOrder } from '../src/orders/create.ts';
import { markShipped, payOrder } from '../src/orders/lifecycle.ts';
import { addNote, notesPerAgent, orderTimeline, resendStatusMail, searchNotes } from '../src/support.ts';
import type { Order } from '../src/types.ts';

const start = new Date('2026-01-08T09:00:00Z');
const at = (minutes: number): Date => new Date(start.getTime() + minutes * MINUTE);
setStock('STK-05', 100);

let count = 0;
function newOrder(email: string): Order {
  count++;
  return createOrder(
    {
      idempotencyKey: `support-${count}`,
      email,
      country: 'DE',
      address: { name: 'Emil Hahn', street: 'Brunnenstr. 6', postcode: '10119', city: 'Berlin' },
      lines: [{ sku: 'STK-05', quantity: 10 }],
    },
    at(0),
  );
}

test('the timeline shows an order’s steps and notes in order', () => {
  const order = newOrder('emil@example.com');
  payOrder(order.id, at(5));
  addNote(order.id, 'jon', 'customer asked for gift wrap', at(7));
  markShipped(order.id, 'JJD000555', at(60));
  assert.deepEqual(
    orderTimeline(order.id).map((e) => e.what),
    [
      'pending',
      'pending -> paid',
      'note: customer asked for gift wrap',
      'paid -> shipped',
      'handed to carrier (JJD000555)',
    ],
  );
});

test('notes can be searched', () => {
  const order = newOrder('notes@example.com');
  addNote(order.id, 'lea', 'Parcel was left with a neighbour', at(10));
  addNote(order.id, 'jon', 'Neighbour confirmed', at(12));
  assert.deepEqual(
    searchNotes('neighbour').map((n) => n.agent),
    ['jon', 'lea'],
  );
  assert.equal(notesPerAgent().lea, 1);
});

test('support can send the status mail again', () => {
  const order = newOrder('lost-mail@example.com');
  payOrder(order.id, at(20));
  const mail = resendStatusMail(order.id, at(30));
  assert.match(mail?.subject ?? '', /^Danke für deine Bestellung/);
  assert.equal(mailsTo('lost-mail@example.com').length, 1);
});
