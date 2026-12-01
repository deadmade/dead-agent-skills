import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MINUTE } from '../src/clock.ts';
import { setStock } from '../src/inventory.ts';
import { mailsTo } from '../src/mail/outbox.ts';
import { sendPaymentReminders } from '../src/mail/reminders.ts';
import { languageFor, orderMail } from '../src/notifications.ts';
import { createOrder } from '../src/orders/create.ts';
import { payOrder } from '../src/orders/lifecycle.ts';
import type { NewOrder } from '../src/types.ts';

const start = new Date('2026-01-26T10:00:00Z');
const at = (minutes: number): Date => new Date(start.getTime() + minutes * MINUTE);
setStock('BAG-04', 100);

let count = 0;
function newOrder(email: string, country: string): NewOrder {
  count++;
  return {
    idempotencyKey: `notifications-${count}`,
    email,
    country,
    address: { name: 'Paul Wagner', street: 'Gartenweg 5', postcode: '6020', city: 'Innsbruck' },
    lines: [{ sku: 'BAG-04', quantity: 2 }],
  };
}

test('German-speaking countries get German mails', () => {
  const order = createOrder(newOrder('paul@example.com', 'AT'), at(0));
  payOrder(order.id, at(1));
  const mail = orderMail('paid', order, languageFor(order.country));
  assert.match(mail.subject, /^Danke für deine Bestellung/);
  assert.match(mail.body, /^Hallo,/);
});

test('other countries get English mails', () => {
  assert.equal(languageFor('FR'), 'en');
  const order = createOrder(newOrder('claire@example.com', 'DE'), at(0));
  const mail = orderMail('cancelled', order, languageFor('FR'));
  assert.match(mail.subject, /^Your order has been cancelled/);
});

test('Dutch orders get Dutch mails', () => {
  assert.equal(languageFor('NL'), 'nl');
  const order = createOrder(newOrder('daan@example.com', 'NL'), at(50));
  payOrder(order.id, at(51));
  const mail = orderMail('paid', order, languageFor(order.country));
  assert.match(mail.subject, /^Bedankt voor je bestelling/);
  assert.match(mail.body, /we hebben 24,70 € ontvangen voor bestelling/);
});

test('the payment reminder goes out a quarter of an hour after the order', () => {
  const order = createOrder(newOrder('later@example.com', 'DE'), at(100));
  sendPaymentReminders(at(114));
  assert.deepEqual(mailsTo('later@example.com'), []);
  sendPaymentReminders(at(115));
  const [reminder] = mailsTo('later@example.com');
  assert.match(reminder.subject, new RegExp(order.id));
  sendPaymentReminders(at(120));
  assert.equal(mailsTo('later@example.com').length, 1);
});

test('a paid mail names the amount', () => {
  const order = createOrder(newOrder('amount@example.com', 'CH'), at(200));
  payOrder(order.id, at(201));
  assert.match(orderMail('paid', order, 'de').body, /wir haben 24,70 € für die Bestellung/);
  assert.match(orderMail('paid', order, 'en').body, /we have received 24\.70 EUR for order/);
});
