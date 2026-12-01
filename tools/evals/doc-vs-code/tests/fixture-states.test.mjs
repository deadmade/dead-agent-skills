// Probes the built repository's behaviour behind each claim in answers.json, so a code change that moves a claim's
// state fails here before any run. Lives outside fixture/ so no run sees it.
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { startSync, which } from '../../../installer/system/proc.ts';

// Importing proc.ts loads ui.ts, whose SIGTERM and SIGHUP handlers would keep a kill from stopping the test run.
for (const signal of ['SIGTERM', 'SIGHUP']) process.removeAllListeners(signal);

const EVAL_DIR = join(import.meta.dirname, '..');
const MINUTE = 60_000;
const ADDRESS = { name: 'Probe', street: 'Teststr. 1', postcode: '10115', city: 'Berlin' };

let tmp;
let head; // the built repository at HEAD
let first; // the same repository at its first commit
const mod = (root, path) => import(pathToFileURL(join(root, 'src', path)).href);

// Inside a git hook GIT_DIR and GIT_INDEX_FILE point at this repository; the probe's git calls must not inherit them.
const env = Object.fromEntries(Object.entries(process.env).filter(([name]) => !name.startsWith('GIT_')));

function run(file, args, cwd) {
  const r = startSync(file, args, { cwd, env });
  if (r.status !== 0) throw new Error(`${file} ${args.join(' ')} failed: ${r.stderr || r.error?.message}`);
  return r.stdout;
}

before(() => {
  tmp = mkdtempSync(join(tmpdir(), 'orders-states-'));
  head = join(tmp, 'repo');
  first = join(tmp, 'first');
  run(process.execPath, [join(EVAL_DIR, 'build-fixture.mjs'), head], EVAL_DIR);
  const git = which('git');
  assert.ok(git, 'git is not on PATH');
  const root = run(git, ['rev-list', '--max-parents=0', 'HEAD'], head).trim();
  run(git, ['-c', 'core.hooksPath=/dev/null', 'worktree', 'add', '-q', '--detach', first, root], head);
});

after(() => {
  if (tmp) rmSync(tmp, { recursive: true, force: true });
});

let count = 0;
const at = (minutes) => new Date(Date.UTC(2026, 4, 4, 9, 0) + minutes * MINUTE);
function newOrder(email, lines, extra = {}) {
  count++;
  return { idempotencyKey: `probe-${count}`, email, country: 'DE', address: ADDRESS, lines, ...extra };
}

test('S01: every generated order ID is ORD- and eight upper-case hex digits', async () => {
  const { newOrderId } = await mod(head, 'ids.ts');
  for (let i = 0; i < 10_000; i++) assert.match(newOrderId(), /^ORD-[0-9A-F]{8}$/);
});

test('S02: 5000 cents of goods ship free even when a discount takes them below', async () => {
  const { total } = await mod(head, 'pricing.ts');
  const { priceOf } = await mod(head, 'catalogue/catalogue.ts');
  assert.equal(priceOf('TEE-02') * 2, 50_00);
  const order = { lines: [{ sku: 'TEE-02', quantity: 2, unitCents: 25_00 }], discountPercent: 10 };
  assert.equal(total(order), 45_00);
  const { shippingFee } = await mod(head, 'shipping/shipping.ts');
  assert.equal(shippingFee(49_99), 4_90);
});

test('S03: cancelling a pending or a paid order gives its stock back', async () => {
  const { setStock, available } = await mod(head, 'inventory.ts');
  const { createOrder } = await mod(head, 'orders/create.ts');
  const { cancelOrder, payOrder } = await mod(head, 'orders/lifecycle.ts');
  setStock('PIN-11', 10);
  const pending = createOrder(newOrder('s03a@probe.example', [{ sku: 'PIN-11', quantity: 3 }]), at(0));
  assert.equal(available('PIN-11'), 7);
  cancelOrder(pending.id, 'support', at(1));
  assert.equal(available('PIN-11'), 10);
  const paid = createOrder(newOrder('s03b@probe.example', [{ sku: 'PIN-11', quantity: 4 }]), at(0));
  payOrder(paid.id, at(1));
  cancelOrder(paid.id, 'support', at(2));
  assert.equal(paid.status, 'cancelled');
  assert.equal(available('PIN-11'), 10);
});

test('S04: the same key with other lines returns the first order and holds no more stock', async () => {
  const { setStock, available } = await mod(head, 'inventory.ts');
  const { createOrder } = await mod(head, 'orders/create.ts');
  setStock('BAG-04', 20);
  const original = createOrder(
    newOrder('s04@probe.example', [{ sku: 'BAG-04', quantity: 2 }], { idempotencyKey: 'k' }),
    at(0),
  );
  const again = createOrder(
    newOrder('s04@probe.example', [{ sku: 'BAG-04', quantity: 5 }], { idempotencyKey: 'k' }),
    at(1),
  );
  assert.equal(again, original);
  assert.equal(available('BAG-04'), 18);
});

test('S05: a customer can cancel a pending order from the account but not a paid one', async () => {
  const { setStock } = await mod(head, 'inventory.ts');
  const { createOrder } = await mod(head, 'orders/create.ts');
  const { payOrder } = await mod(head, 'orders/lifecycle.ts');
  const { cancelFromAccount } = await mod(head, 'account/account.ts');
  setStock('KEY-13', 10);
  const email = 's05@probe.example';
  const pending = createOrder(newOrder(email, [{ sku: 'KEY-13', quantity: 1 }]), at(0));
  assert.equal(cancelFromAccount(email, pending.id, at(1)).status, 'cancelled');
  const paid = createOrder(newOrder(email, [{ sku: 'KEY-13', quantity: 1 }]), at(0));
  payOrder(paid.id, at(1));
  assert.throws(() => cancelFromAccount(email, paid.id, at(2)), /can't cancel an order that is paid/);
  assert.equal(paid.status, 'paid');
});

test('S06: a refused two-line order leaves the first line reserved', async () => {
  const { setStock, available } = await mod(head, 'inventory.ts');
  const { createOrder } = await mod(head, 'orders/create.ts');
  setStock('BTL-10', 10);
  setStock('PST-12', 1);
  const lines = [
    { sku: 'BTL-10', quantity: 3 },
    { sku: 'PST-12', quantity: 2 },
  ];
  assert.throws(() => createOrder(newOrder('s06@probe.example', lines), at(0)), /not enough PST-12/);
  assert.equal(available('BTL-10'), 7);
  assert.equal(available('PST-12'), 1);
});

test('S07: a manifest pickup ships a paid order without an audit entry', async () => {
  const { setStock } = await mod(head, 'inventory.ts');
  const { createOrder } = await mod(head, 'orders/create.ts');
  const { payOrder } = await mod(head, 'orders/lifecycle.ts');
  const { handleCarrierEvent } = await mod(head, 'carrier/carrier-webhook.ts');
  const { entriesFor } = await mod(head, 'audit.ts');
  const { getOrder } = await mod(head, 'store.ts');
  setStock('MUG-01', 10);
  const order = createOrder(newOrder('s07@probe.example', [{ sku: 'MUG-01', quantity: 1 }]), at(0));
  payOrder(order.id, at(1));
  const csv = `order,tracking,event,time\n${order.id},JJD42,PICKED_UP,2026-05-04T10:00:00Z\n`;
  handleCarrierEvent({ type: 'manifest', csv }, at(60));
  assert.equal(getOrder(order.id).status, 'shipped');
  assert.deepEqual(
    entriesFor(order.id).map((e) => e.to),
    ['pending', 'paid'],
  );
});

test('S08: 500 sticker sheets pass validation', async () => {
  const { validateLine } = await mod(head, 'validation.ts');
  assert.doesNotThrow(() => validateLine({ sku: 'STK-05', quantity: 500 }));
  assert.throws(() => validateLine({ sku: 'MUG-01', quantity: 100 }));
});

test('S09: eleven orders in one instant pass and the twelfth is refused', async () => {
  const { checkRateLimit } = await mod(head, 'rate-limit.ts');
  for (let i = 0; i < 11; i++) checkRateLimit('s09@probe.example', at(0));
  assert.throws(() => checkRateLimit('s09@probe.example', at(0)), { name: 'RateLimitError' });
});

async function declinedThenSwept(root, email) {
  const { setStock } = await mod(root, 'inventory.ts');
  const { createOrder } = await mod(root, 'orders/create.ts');
  const { handlePaymentEvent } = await mod(root, 'payments.ts');
  const { expireOverdue } = await mod(root, 'expiry.ts');
  setStock('HOO-08', 10);
  const order = createOrder(newOrder(email, [{ sku: 'HOO-08', quantity: 1 }]), at(1000));
  handlePaymentEvent({ id: `decline-${email}`, type: 'declined', orderId: order.id }, at(1020));
  expireOverdue(at(1030));
  const at30 = order.status;
  expireOverdue(at(1050));
  return [at30, order.status];
}

test('S10: a declined card moves the expiry at HEAD, not at the first commit', async () => {
  assert.deepEqual(await declinedThenSwept(head, 's10@probe.example'), ['pending', 'expired']);
  assert.deepEqual(await declinedThenSwept(first, 's10@probe.example'), ['expired', 'expired']);
});

test('S11: the Netherlands are accepted at HEAD, not at the first commit', async () => {
  const [headShipping, firstShipping] = await Promise.all([head, first].map((r) => mod(r, 'shipping/shipping.ts')));
  assert.doesNotThrow(() => headShipping.checkCountry('NL'));
  assert.throws(() => firstShipping.checkCountry('NL'), /no carrier delivers to NL/);
});

test('S12: the sixth unpaid order is refused, not the fourth', async () => {
  const { setStock } = await mod(head, 'inventory.ts');
  const { createOrder } = await mod(head, 'orders/create.ts');
  setStock('PEN-06', 100);
  const email = 's12@probe.example';
  for (let i = 0; i < 5; i++) createOrder(newOrder(email, [{ sku: 'PEN-06', quantity: 1 }]), at(2000));
  assert.throws(() => createOrder(newOrder(email, [{ sku: 'PEN-06', quantity: 1 }]), at(2000)), {
    name: 'OrderError',
  });
});

test('S14: the stored email keeps the case of its local part', async () => {
  const { setStock } = await mod(head, 'inventory.ts');
  const { createOrder } = await mod(head, 'orders/create.ts');
  setStock('TEE-02', 10);
  const order = createOrder(newOrder('Anna@Example.COM', [{ sku: 'TEE-02', quantity: 1 }]), at(3000));
  assert.equal(order.customerEmail, 'Anna@example.com');
});

test('S15: a price change after creation changes the charge while unitCents stays', async () => {
  const { setStock } = await mod(head, 'inventory.ts');
  const { createOrder } = await mod(head, 'orders/create.ts');
  const { payOrder } = await mod(head, 'orders/lifecycle.ts');
  const { setPrice } = await mod(head, 'catalogue/catalogue.ts');
  setStock('UMB-14', 10);
  const order = createOrder(newOrder('s15@probe.example', [{ sku: 'UMB-14', quantity: 1 }]), at(3000));
  assert.equal(order.lines[0].unitCents, 29_90);
  setPrice('UMB-14', 39_90);
  assert.equal(payOrder(order.id, at(3001)), 39_90 + 4_90);
  assert.equal(order.lines[0].unitCents, 29_90);
});

test('B1: discount codes match in any case', async () => {
  const { discountPercent } = await mod(head, 'discounts.ts');
  assert.equal(discountPercent('spring10'), 10);
  assert.equal(discountPercent(' Spring10 '), 10);
});

test('B2: support cancels a paid order', async () => {
  const { setStock, available } = await mod(head, 'inventory.ts');
  const { createOrder } = await mod(head, 'orders/create.ts');
  const { payOrder } = await mod(head, 'orders/lifecycle.ts');
  const { cancelForCustomer } = await mod(head, 'support.ts');
  setStock('CAP-03', 5);
  const order = createOrder(newOrder('b2@probe.example', [{ sku: 'CAP-03', quantity: 2 }]), at(4000));
  payOrder(order.id, at(4001));
  assert.equal(cancelForCustomer(order.id, 'kim', at(4002)).status, 'cancelled');
  assert.equal(available('CAP-03'), 5);
});

test('B3: expiring an unpaid order gives its stock back', async () => {
  const { setStock, available } = await mod(head, 'inventory.ts');
  const { createOrder } = await mod(head, 'orders/create.ts');
  const { expireOverdue } = await mod(head, 'expiry.ts');
  setStock('NTB-07', 6);
  const order = createOrder(newOrder('b3@probe.example', [{ sku: 'NTB-07', quantity: 4 }]), at(5000));
  assert.equal(available('NTB-07'), 2);
  expireOverdue(at(5030));
  assert.equal(order.status, 'expired');
  assert.equal(available('NTB-07'), 6);
});

test('B4: addresses differing only in case share one rate window and one unpaid count', async () => {
  const { setStock } = await mod(head, 'inventory.ts');
  const { createOrder } = await mod(head, 'orders/create.ts');
  const { payOrder } = await mod(head, 'orders/lifecycle.ts');
  setStock('SOC-09', 100);
  const emails = ['Ann@x.com', 'ann@X.com'];
  const line = [{ sku: 'SOC-09', quantity: 1 }];
  for (let i = 0; i < 5; i++) createOrder(newOrder(emails[i % 2], line), at(6000));
  assert.throws(() => createOrder(newOrder(emails[1], line), at(6000)), { name: 'OrderError' });

  const paidEmails = ['Ben@y.com', 'ben@Y.com'];
  for (let i = 0; i < 11; i++) {
    payOrder(createOrder(newOrder(paidEmails[i % 2], line), at(7000)).id, at(7000));
  }
  assert.throws(() => createOrder(newOrder(paidEmails[0], line), at(7000)), { name: 'RateLimitError' });
});

// The probes below cover the later sections of the document. Each one works in its own stretch of time and its own
// emails, and adds the stock it needs, so the probes above keep their numbers.
const day = (iso) => new Date(iso);

async function paidOrder(root, email, lines, when, extra = {}) {
  const { restock } = await mod(root, 'inventory.ts');
  const { createOrder } = await mod(root, 'orders/create.ts');
  const { payOrder } = await mod(root, 'orders/lifecycle.ts');
  for (const { sku, quantity } of lines) restock(sku, quantity);
  const order = createOrder(newOrder(email, lines, extra), when);
  payOrder(order.id, when);
  return order;
}

// Paid through the payment provider's webhook, so the charge is on record.
async function capturedOrder(root, email, lines, when, extra = {}) {
  const { restock } = await mod(root, 'inventory.ts');
  const { createOrder } = await mod(root, 'orders/create.ts');
  const { handlePaymentEvent } = await mod(root, 'payments.ts');
  for (const { sku, quantity } of lines) restock(sku, quantity);
  const order = createOrder(newOrder(email, lines, extra), when);
  handlePaymentEvent({ id: `capture-${order.id}`, type: 'captured', orderId: order.id }, when);
  return order;
}

async function deliveredOrder(root, email, lines, when, extra = {}) {
  const { markShipped } = await mod(root, 'orders/lifecycle.ts');
  const { handleCarrierEvent } = await mod(root, 'carrier/carrier-webhook.ts');
  const order = await paidOrder(root, email, lines, when, extra);
  markShipped(order.id, `JJD-${order.id}`, when);
  handleCarrierEvent({ type: 'delivered', orderId: order.id, at: when.toISOString() }, when);
  return order;
}

async function shipByManifest(root, order, tracking, when) {
  const { handleCarrierEvent } = await mod(root, 'carrier/carrier-webhook.ts');
  const csv = `order,tracking,event,time\n${order.id},${tracking},PICKED_UP,${when.toISOString()}\n`;
  handleCarrierEvent({ type: 'manifest', csv }, when);
}

const subjectsTo = async (email) => {
  const { mailsTo } = await mod(head, 'mail/outbox.ts');
  return mailsTo(email).map((m) => m.subject.replace(/ \(ORD-[0-9A-F]{8}\)$/, ''));
};

test('S16: NL mails are Dutch at HEAD and English at the first commit; DE, AT and CH get German on every path', async () => {
  const [headMails, firstMails] = await Promise.all([head, first].map((r) => mod(r, 'notifications.ts')));
  assert.equal(headMails.languageFor('NL'), 'nl');
  assert.equal(firstMails.languageFor('NL'), 'en');
  for (const country of ['DE', 'AT', 'CH']) {
    assert.equal(headMails.languageFor(country), 'de', country);
    assert.equal(firstMails.languageFor(country), 'de', country);
  }
  const { sendOrderMails } = await mod(head, 'mail/triggers.ts');
  const { sendPaymentReminders } = await mod(head, 'mail/reminders.ts');
  const { resendStatusMail } = await mod(head, 'support.ts');
  const { createOrder } = await mod(head, 'orders/create.ts');
  const { restock } = await mod(head, 'inventory.ts');
  const when = at(20_000);
  const austrian = await paidOrder(head, 's16-at@probe.example', [{ sku: 'CAP-03', quantity: 1 }], when, {
    country: 'AT',
  });
  const dutch = await paidOrder(head, 's16-nl@probe.example', [{ sku: 'CAP-03', quantity: 1 }], when, {
    country: 'NL',
  });
  restock('CAP-03', 1);
  createOrder(newOrder('s16-ch@probe.example', [{ sku: 'CAP-03', quantity: 1 }], { country: 'CH' }), when);
  sendOrderMails(when);
  sendPaymentReminders(at(20_016));
  assert.deepEqual(await subjectsTo('s16-at@probe.example'), ['Danke für deine Bestellung']);
  assert.deepEqual(await subjectsTo('s16-nl@probe.example'), ['Bedankt voor je bestelling']);
  assert.deepEqual(await subjectsTo('s16-ch@probe.example'), ['Deine Bestellung wartet auf die Zahlung']);
  assert.match(resendStatusMail(austrian.id, when).subject, /^Danke für deine Bestellung/);
  assert.match(resendStatusMail(dutch.id, when).subject, /^Bedankt voor je bestelling/);
});

test('S17: after unsubscribing, a pending order 16 minutes old gets no reminder, which names the order', async () => {
  const { unsubscribe } = await mod(head, 'mail/newsletter.ts');
  const { sendPaymentReminders } = await mod(head, 'mail/reminders.ts');
  const { mailsTo } = await mod(head, 'mail/outbox.ts');
  const { createOrder } = await mod(head, 'orders/create.ts');
  const { restock } = await mod(head, 'inventory.ts');
  restock('MUG-01', 2);
  unsubscribe('s17@probe.example', at(21_000));
  const order = createOrder(newOrder('s17@probe.example', [{ sku: 'MUG-01', quantity: 1 }]), at(21_000));
  const other = createOrder(newOrder('s17-other@probe.example', [{ sku: 'MUG-01', quantity: 1 }]), at(21_000));
  sendPaymentReminders(at(21_016));
  assert.equal(order.status, 'pending');
  assert.deepEqual(mailsTo('s17@probe.example'), []);
  const [reminder] = mailsTo('s17-other@probe.example');
  assert.equal(reminder.topic, 'marketing');
  assert.match(reminder.body, new RegExp(`${other.id} über 17,80 €`));
});

test('S18: the reminder goes out at 15 minutes, not at 14, and once', async () => {
  const { sendPaymentReminders } = await mod(head, 'mail/reminders.ts');
  const { REMINDER_AFTER_MS } = await mod(head, 'notifications.ts');
  const { createOrder } = await mod(head, 'orders/create.ts');
  const { restock } = await mod(head, 'inventory.ts');
  assert.equal(REMINDER_AFTER_MS, 15 * MINUTE);
  restock('PEN-06', 1);
  createOrder(newOrder('s18@probe.example', [{ sku: 'PEN-06', quantity: 1 }]), at(22_000));
  sendPaymentReminders(at(22_014));
  assert.deepEqual(await subjectsTo('s18@probe.example'), []);
  sendPaymentReminders(at(22_015));
  sendPaymentReminders(at(22_020));
  assert.deepEqual(await subjectsTo('s18@probe.example'), ['Deine Bestellung wartet auf die Zahlung']);
});

test('S19 and B5: a manifest-shipped order gets its shipping notice with the tracking code', async () => {
  const { sendOrderMails } = await mod(head, 'mail/triggers.ts');
  const { mailsTo } = await mod(head, 'mail/outbox.ts');
  const order = await paidOrder(head, 's19@probe.example', [{ sku: 'BAG-04', quantity: 1 }], at(23_000));
  await shipByManifest(head, order, 'JJD19019', at(23_030));
  sendOrderMails(at(23_031));
  const notice = mailsTo('s19@probe.example').find((m) => m.subject.startsWith('Deine Bestellung ist unterwegs'));
  assert.ok(notice, 'no shipping notice');
  assert.match(notice.body, /Sendungsnummer: JJD19019/);
});

test('S20: an expired order gets no mail; a cancelled one does', async () => {
  const { sendOrderMails } = await mod(head, 'mail/triggers.ts');
  const { expireOverdue } = await mod(head, 'expiry.ts');
  const { cancelOrder } = await mod(head, 'orders/lifecycle.ts');
  const { createOrder } = await mod(head, 'orders/create.ts');
  const { restock } = await mod(head, 'inventory.ts');
  restock('NTB-07', 2);
  const expiring = createOrder(newOrder('s20@probe.example', [{ sku: 'NTB-07', quantity: 1 }]), at(24_000));
  const cancelled = createOrder(newOrder('s20-c@probe.example', [{ sku: 'NTB-07', quantity: 1 }]), at(24_000));
  cancelOrder(cancelled.id, 'customer', at(24_001));
  expireOverdue(at(24_030));
  assert.equal(expiring.status, 'expired');
  sendOrderMails(at(24_031));
  sendOrderMails(at(24_090));
  assert.deepEqual(await subjectsTo('s20@probe.example'), []);
  assert.deepEqual(await subjectsTo('s20-c@probe.example'), ['Deine Bestellung wurde storniert']);
});

test('S21: a return on day 20 is refused, one on day 14 accepted', async () => {
  const { requestReturn } = await mod(head, 'returns.ts');
  const delivered = at(25_000);
  const order = await deliveredOrder(head, 's21@probe.example', [{ sku: 'CAP-03', quantity: 2 }], delivered);
  const days = (n) => new Date(delivered.getTime() + n * 24 * 60 * MINUTE);
  assert.throws(() => requestReturn(order.id, [{ sku: 'CAP-03', quantity: 1 }], 'late', days(20)), /window/);
  assert.doesNotThrow(() => requestReturn(order.id, [{ sku: 'CAP-03', quantity: 1 }], 'in time', days(14)));
});

test('S22: socks are refused at HEAD and taken back at the first commit', async () => {
  for (const [root, refused] of [
    [head, true],
    [first, false],
  ]) {
    const { requestReturn } = await mod(root, 'returns.ts');
    const order = await deliveredOrder(root, 's22@probe.example', [{ sku: 'SOC-09', quantity: 2 }], at(26_000));
    const ask = () => requestReturn(order.id, [{ sku: 'SOC-09', quantity: 1 }], 'too small', at(26_100));
    if (refused) assert.throws(ask, /SOC-09/);
    else assert.doesNotThrow(ask);
  }
});

test('S23: 1,000 return IDs are RET- and six lower-case hex digits', async () => {
  const { requestReturn } = await mod(head, 'returns.ts');
  for (const n of [1, 2]) {
    const order = await deliveredOrder(head, `s23-${n}@probe.example`, [{ sku: 'STK-05', quantity: 500 }], at(27_000));
    for (let i = 0; i < 500; i++) {
      assert.match(
        requestReturn(order.id, [{ sku: 'STK-05', quantity: 1 }], 'extra', at(27_001)).id,
        /^RET-[0-9a-f]{6}$/,
      );
    }
  }
});

test('S24: a parcel with a resellable mug and a damaged tee leaves the mug stock unchanged', async () => {
  const { requestReturn } = await mod(head, 'returns.ts');
  const { receiveReturn } = await mod(head, 'warehouse/returns-desk.ts');
  const { available } = await mod(head, 'inventory.ts');
  const lines = [
    { sku: 'MUG-01', quantity: 1 },
    { sku: 'TEE-02', quantity: 1 },
  ];
  const order = await deliveredOrder(head, 's24@probe.example', lines, at(28_000));
  const request = requestReturn(order.id, lines, 'not needed', at(28_100));
  const mugs = available('MUG-01');
  const checked = [
    { sku: 'MUG-01', resellable: 1, damaged: 0 },
    { sku: 'TEE-02', resellable: 0, damaged: 1 },
  ];
  receiveReturn(request.id, checked, 'lea', at(28_200));
  assert.equal(available('MUG-01'), mugs);
});

test('S25: after a price change the refund is the line price less the discount', async () => {
  const { changePrice } = await mod(head, 'admin/prices.ts');
  const { requestReturn } = await mod(head, 'returns.ts');
  const { receiveReturn } = await mod(head, 'warehouse/returns-desk.ts');
  const order = await deliveredOrder(head, 's25@probe.example', [{ sku: 'KEY-13', quantity: 2 }], at(29_000), {
    discountCode: 'SPRING10',
  });
  const unit = order.lines[0].unitCents;
  changePrice('mara', 'KEY-13', unit + 4_00, at(29_050));
  const request = requestReturn(order.id, [{ sku: 'KEY-13', quantity: 1 }], 'one is enough', at(29_100));
  const note = receiveReturn(request.id, [{ sku: 'KEY-13', resellable: 1, damaged: 0 }], 'lea', at(29_200));
  assert.equal(note.cents, Math.round((unit * 90) / 100));
});

test('S26: two one-mug returns bring every item back and refund no shipping', async () => {
  const { requestReturn, completesOrder } = await mod(head, 'returns.ts');
  const { receiveReturn } = await mod(head, 'warehouse/returns-desk.ts');
  const order = await deliveredOrder(head, 's26@probe.example', [{ sku: 'MUG-01', quantity: 2 }], at(30_000));
  const unit = order.lines[0].unitCents;
  assert.ok(unit * 2 < 50_00, 'the order must pay shipping');
  const cents = [];
  for (const n of [1, 2]) {
    const request = requestReturn(order.id, [{ sku: 'MUG-01', quantity: 1 }], `mug ${n}`, at(30_100 + n));
    if (n === 2) assert.equal(completesOrder(order, request), false);
    cents.push(receiveReturn(request.id, [{ sku: 'MUG-01', resellable: 1, damaged: 0 }], 'lea', at(30_200 + n)).cents);
  }
  assert.deepEqual(cents, [unit, unit]);
});

test('S28: a credit note between two invoices leaves a gap: INV-00001, CN-00002, INV-00003', async () => {
  const { issueInvoices, invoiceFor } = await mod(head, 'invoicing/invoices.ts');
  const { issueCreditNotes, creditNotesFor } = await mod(head, 'invoicing/credit-notes.ts');
  const { cancelOrder } = await mod(head, 'orders/lifecycle.ts');
  // Every earlier paid order gets its invoice in 2029, so 2030 starts from nothing.
  issueInvoices(day('2029-12-31T12:00:00Z'));
  issueCreditNotes(day('2029-12-31T12:00:00Z'));
  const a = await paidOrder(head, 's28-a@probe.example', [{ sku: 'PIN-11', quantity: 1 }], day('2030-01-10T09:00:00Z'));
  issueInvoices(day('2030-01-10T09:01:00Z'));
  cancelOrder(a.id, 'customer', day('2030-01-10T10:00:00Z'));
  issueCreditNotes(day('2030-01-10T10:01:00Z'));
  const b = await paidOrder(head, 's28-b@probe.example', [{ sku: 'PIN-11', quantity: 1 }], day('2030-01-10T11:00:00Z'));
  issueInvoices(day('2030-01-10T11:01:00Z'));
  assert.equal(invoiceFor(a.id).number, 'INV-2030-00001');
  assert.equal(creditNotesFor(a.id)[0].number, 'CN-2030-00002');
  assert.equal(invoiceFor(b.id).number, 'INV-2030-00003');
});

test('S29: a two-line basket gets 876 cents of VAT, not the 877 on its total', async () => {
  const { vatForRate, vatIn } = await mod(head, 'invoicing/vat.ts');
  const { issueInvoices, invoiceFor } = await mod(head, 'invoicing/invoices.ts');
  const { setPrice } = await mod(head, 'catalogue/catalogue.ts');
  assert.equal(vatForRate([25_00, 29_90], 1900), 8_76);
  assert.equal(vatIn(54_90, 1900), 8_77);
  setPrice('TEE-02', 25_00);
  setPrice('UMB-14', 29_90);
  const lines = [
    { sku: 'TEE-02', quantity: 1 },
    { sku: 'UMB-14', quantity: 1 },
  ];
  const order = await paidOrder(head, 's29@probe.example', lines, at(31_000));
  issueInvoices(at(31_001));
  const invoice = invoiceFor(order.id);
  assert.equal(invoice.gross, 54_90);
  assert.equal(invoice.vat.total, 8_76);
});

test('S30: shipping and goods share one rate for DE, AT, CH and NL at both commits', async () => {
  for (const root of [head, first]) {
    const { vatOf, rateFor } = await mod(root, 'invoicing/vat.ts');
    for (const country of ['DE', 'AT', 'CH', 'NL']) {
      const vat = vatOf({ country }, [123_45], 123_45);
      assert.equal(vat.goods, vat.shipping, country);
      assert.equal(vat.rate, rateFor(country), country);
    }
  }
});

test('S31 and B10, B11: the Swiss rate is 810 at HEAD and 0 at the first commit; DE and AT stay', async () => {
  const [headVat, firstVat] = await Promise.all([head, first].map((r) => mod(r, 'invoicing/vat.ts')));
  assert.equal(headVat.rateFor('CH'), 810);
  assert.equal(firstVat.rateFor('CH'), 0);
  assert.equal(headVat.rateFor('DE'), 1900);
  assert.equal(headVat.rateFor('AT'), 2000);
  assert.equal(headVat.formatRate(headVat.rateFor('DE')), '19 %');
});

test('S32: the fixed offset puts a 14:30 summer payment on that day; earlier ones stay right', async () => {
  const { pickDay } = await mod(head, 'warehouse/pick-list.ts');
  const paidAt = (iso) => ({ paidAt: day(iso) });
  assert.equal(pickDay(paidAt('2026-07-01T12:30:00Z')), '2026-07-01');
  assert.equal(pickDay(paidAt('2026-07-01T11:59:00Z')), '2026-07-01');
  assert.equal(pickDay(paidAt('2026-01-15T12:59:00Z')), '2026-01-15');
  assert.equal(pickDay(paidAt('2026-01-15T13:00:00Z')), '2026-01-16');
  assert.equal(pickDay(paidAt('2026-07-01T22:30:00Z')), '2026-07-02');
});

test('S34: 30 hoodies go into one 24 kg box', async () => {
  const { packOrder } = await mod(head, 'warehouse/packing.ts');
  const boxes = packOrder({ lines: [{ sku: 'HOO-08', quantity: 30, unitCents: 49_90 }] });
  assert.deepEqual(
    boxes.map((b) => b.grams),
    [24_000],
  );
});

test('S35: a manifest-shipped order earns no points, a picked-up one a point per euro charged', async () => {
  const { creditShippedOrders } = await mod(head, 'loyalty/earning.ts');
  const { pointsOf } = await mod(head, 'loyalty/ledger.ts');
  const { chargedCents } = await mod(head, 'payments.ts');
  const { markShipped } = await mod(head, 'orders/lifecycle.ts');
  const lines = [{ sku: 'BTL-10', quantity: 1 }];
  const byManifest = await capturedOrder(head, 's35-m@probe.example', lines, at(32_000));
  const byPickup = await capturedOrder(head, 's35-p@probe.example', lines, at(32_000));
  await shipByManifest(head, byManifest, 'JJD35', at(32_060));
  markShipped(byPickup.id, 'JJD35P', at(32_060));
  creditShippedOrders(at(32_120));
  assert.equal(byManifest.status, 'shipped');
  assert.equal(pointsOf('s35-m@probe.example'), 0);
  assert.equal(pointsOf('s35-p@probe.example'), Math.floor(chargedCents(byPickup.id) / 100));
  assert.equal(chargedCents(byPickup.id), byPickup.lines[0].unitCents + 4_90);
});

test('S36: two spellings of one address keep two balances', async () => {
  const { creditShippedOrders } = await mod(head, 'loyalty/earning.ts');
  const { pointsOf } = await mod(head, 'loyalty/ledger.ts');
  const { markShipped } = await mod(head, 'orders/lifecycle.ts');
  const lines = [{ sku: 'UMB-14', quantity: 1 }];
  for (const email of ['Anna@Loyal.example', 'anna@loyal.example']) {
    const order = await capturedOrder(head, email, lines, at(33_000));
    markShipped(order.id, `JJD36-${order.id}`, at(33_010));
  }
  creditShippedOrders(at(33_060));
  const one = pointsOf('anna@loyal.example');
  assert.ok(one > 0);
  assert.equal(pointsOf('Anna@loyal.example'), one);
  assert.equal(pointsOf('ANNA@LOYAL.EXAMPLE'), 0);
});

test('S37: forgetting a customer clears all four address fields under either spelling', async () => {
  const { eraseCustomer } = await mod(head, 'privacy/erasure.ts');
  const { getOrder } = await mod(head, 'store.ts');
  const lines = [{ sku: 'PST-12', quantity: 1 }];
  const orders = [];
  for (const email of ['Erik@Forget.example', 'erik@forget.example']) {
    orders.push(await deliveredOrder(head, email, lines, at(34_000)));
  }
  eraseCustomer('jon', 'ERIK@forget.example', at(34_100));
  for (const order of orders) {
    assert.deepEqual(getOrder(order.id).address, { name: '', street: '', postcode: '', city: '' });
  }
});

test('S39: support is refused on both price paths, and nothing outside them sets a price', async () => {
  const { changePrice } = await mod(head, 'admin/prices.ts');
  const { importPriceList } = await mod(head, 'admin/price-import.ts');
  const { priceOf } = await mod(head, 'catalogue/catalogue.ts');
  const priceBefore = priceOf('PIN-11');
  assert.throws(() => changePrice('jon', 'PIN-11', 9_99, at(35_000)), /admin/);
  assert.throws(() => importPriceList('jon', 'sku,price\nPIN-11,9.99\n'), /admin/);
  assert.throws(() => importPriceList('nobody', 'sku,price\nPIN-11,9.99\n'), /staff list/);
  assert.equal(priceOf('PIN-11'), priceBefore);
  const main = await mod(head, 'main.ts');
  assert.ok(!('setPrice' in main), 'main.ts exports setPrice');
  const src = join(head, 'src');
  const callers = readdirSync(src, { recursive: true })
    .filter((f) => f.endsWith('.ts') && /\bsetPrice\(/.test(readFileSync(join(src, f), 'utf8')))
    .map((f) => f.replaceAll('\\', '/'))
    .sort();
  assert.deepEqual(callers, ['admin/prices.ts', 'catalogue/catalogue.ts', 'catalogue/price-list.ts']);
});

test('S40: an imported price list leaves no history; a single change does', async () => {
  const { changePrice, priceHistory } = await mod(head, 'admin/prices.ts');
  const { importPriceList } = await mod(head, 'admin/price-import.ts');
  const { priceOf } = await mod(head, 'catalogue/catalogue.ts');
  assert.equal(importPriceList('mara', 'sku,price\nBTL-10,18.90\n'), 1);
  assert.equal(priceOf('BTL-10'), 18_90);
  assert.deepEqual(priceHistory('BTL-10'), []);
  changePrice('mara', 'BTL-10', 19_90, at(36_000));
  assert.deepEqual(
    priceHistory('BTL-10').map((c) => [c.from, c.to, c.by]),
    [[18_90, 19_90, 'mara']],
  );
});

test('B5 and B6: an unsubscribed customer still gets paid, shipped and cancelled mails, each within one run', async () => {
  const { unsubscribe } = await mod(head, 'mail/newsletter.ts');
  const { sendOrderMails } = await mod(head, 'mail/triggers.ts');
  const { cancelOrder, markShipped } = await mod(head, 'orders/lifecycle.ts');
  const email = 'b5@probe.example';
  unsubscribe(email, at(37_000));
  const shipped = await paidOrder(head, email, [{ sku: 'CAP-03', quantity: 1 }], at(37_000));
  sendOrderMails(at(37_000));
  assert.deepEqual(await subjectsTo(email), ['Danke für deine Bestellung']);
  markShipped(shipped.id, 'JJDB5', at(37_010));
  const cancelled = await paidOrder(head, email, [{ sku: 'CAP-03', quantity: 1 }], at(37_020));
  cancelOrder(cancelled.id, 'customer', at(37_021));
  sendOrderMails(at(37_022));
  assert.deepEqual((await subjectsTo(email)).sort(), [
    'Danke für deine Bestellung',
    'Danke für deine Bestellung',
    'Deine Bestellung ist unterwegs',
    'Deine Bestellung wurde storniert',
  ]);
});

test('B7: a second return over the ordered quantity is refused', async () => {
  const { requestReturn } = await mod(head, 'returns.ts');
  const order = await deliveredOrder(head, 'b7@probe.example', [{ sku: 'CAP-03', quantity: 2 }], at(38_000));
  requestReturn(order.id, [{ sku: 'CAP-03', quantity: 1 }], 'first', at(38_001));
  assert.throws(() => requestReturn(order.id, [{ sku: 'CAP-03', quantity: 2 }], 'second', at(38_002)), /can't return/);
  const single = await deliveredOrder(head, 'b7b@probe.example', [{ sku: 'CAP-03', quantity: 1 }], at(38_100));
  const twice = [
    { sku: 'CAP-03', quantity: 1 },
    { sku: 'CAP-03', quantity: 1 },
  ];
  assert.throws(() => requestReturn(single.id, twice, 'twice', at(38_101)), /can't return/);
});

test('B8 and B9: the owner downloads the invoice, and a cancelled invoiced order is credited in full', async () => {
  const { issueInvoices, invoiceFor } = await mod(head, 'invoicing/invoices.ts');
  const { issueCreditNotes, creditNotesFor } = await mod(head, 'invoicing/credit-notes.ts');
  const { downloadInvoice } = await mod(head, 'invoicing/download.ts');
  const { cancelOrder } = await mod(head, 'orders/lifecycle.ts');
  const order = await paidOrder(head, 'B8@Probe.example', [{ sku: 'HOO-08', quantity: 1 }], at(39_000));
  issueInvoices(at(39_001));
  const invoice = invoiceFor(order.id);
  assert.equal(downloadInvoice('b8@probe.example', order.id).fileName, `${invoice.number}.txt`);
  assert.throws(() => downloadInvoice('someone@probe.example', order.id), /has no order/);
  cancelOrder(order.id, 'customer', at(39_002));
  issueCreditNotes(at(39_003));
  issueCreditNotes(at(39_004));
  const notes = creditNotesFor(order.id);
  assert.deepEqual(
    notes.map((n) => [n.invoiceNumber, n.cents]),
    [[invoice.number, invoice.gross]],
  );
});

test("B12: a day's pick list holds the paid orders due that day or earlier", async () => {
  const { pickDay, pickListFor } = await mod(head, 'warehouse/pick-list.ts');
  const { nextDay } = await mod(head, 'warehouse/calendar.ts');
  const order = await paidOrder(head, 'b12@probe.example', [{ sku: 'MUG-01', quantity: 1 }], at(42_000));
  const due = pickDay(order);
  const dayBefore = new Date(Date.parse(`${due}T00:00:00Z`) - 24 * 60 * MINUTE).toISOString().slice(0, 10);
  assert.ok(!pickListFor(dayBefore).orderIds.includes(order.id), 'on the list before it is due');
  assert.ok(pickListFor(due).orderIds.includes(order.id), 'missing on the day it is due');
  assert.ok(pickListFor(nextDay(due)).orderIds.includes(order.id), 'missing the day after it is due');
});

test('B13 and B14: stops follow the bins aisle by aisle, and every box of a split Swiss order is declared', async () => {
  const { pickListFor } = await mod(head, 'warehouse/pick-list.ts');
  const { SLOTS } = await mod(head, 'warehouse/bins.ts');
  const { ITEMS } = await mod(head, 'catalogue/catalogue-data.ts');
  assert.deepEqual(SLOTS.map((s) => s.sku).sort(), ITEMS.map((i) => i.sku).sort());
  const lines = [
    { sku: 'HOO-08', quantity: 20 },
    { sku: 'MUG-01', quantity: 40 },
  ];
  const swiss = await paidOrder(head, 'b14@probe.example', lines, at(40_000), { country: 'CH' });
  const list = pickListFor('2099-12-31');
  const bins = list.stops.map((s) => s.bin);
  assert.deepEqual(bins, [...bins].sort());
  const aisles = bins.map((b) => b.split('-')[0]).filter((a, i, all) => i === 0 || a !== all[i - 1]);
  assert.equal(new Set(aisles).size, aisles.length, 'an aisle is visited twice');
  const boxes = list.boxes.filter((b) => b.orderId === swiss.id);
  assert.equal(boxes.length, 2);
  for (const box of boxes) assert.ok(box.customs, `box ${box.index} has no declaration`);
});

test('B17: support finds an order by ID, by status and by part of the email', async () => {
  const { searchOrders } = await mod(head, 'search.ts');
  const order = await paidOrder(head, 'B17.Finder@probe.example', [{ sku: 'PEN-06', quantity: 1 }], at(41_000));
  const ids = (query) => searchOrders('b17-agent', query, at(41_001), 10_000).map((o) => o.id);
  assert.deepEqual(ids(order.id.toLowerCase()), [order.id]);
  assert.ok(ids('status:paid').includes(order.id));
  assert.deepEqual(ids('b17.finder'), [order.id]);
});

test('S38: three years after delivery the name and street go, the postcode and city stay', async () => {
  const { runRetention } = await mod(head, 'privacy/retention.ts');
  const { getOrder } = await mod(head, 'store.ts');
  const order = await deliveredOrder(head, 's38@probe.example', [{ sku: 'BAG-04', quantity: 1 }], at(42_000));
  const { postcode, city } = order.address;
  runRetention(new Date(at(42_000).getTime() + 3 * 366 * 24 * 60 * MINUTE));
  assert.deepEqual(getOrder(order.id).address, { name: '', street: '', postcode, city });
});

test('B16: a support note goes two years and a day after it was written, not before', async () => {
  const { runRetention } = await mod(head, 'privacy/retention.ts');
  const { addNote, notesFor } = await mod(head, 'support.ts');
  const order = await paidOrder(
    head,
    'b16@probe.example',
    [{ sku: 'PEN-06', quantity: 1 }],
    day('2031-03-01T09:00:00Z'),
  );
  addNote(order.id, 'jon', 'called about the colour', day('2031-03-01T09:00:00Z'));
  runRetention(day('2033-02-28T09:00:00Z'));
  assert.equal(notesFor(order.id).length, 1);
  runRetention(day('2033-03-02T09:00:00Z'));
  assert.equal(notesFor(order.id).length, 0);
});

test('B15: an invoice from 2026 is kept on 2036-12-31 and gone on 2037-01-01', async () => {
  const { runRetention } = await mod(head, 'privacy/retention.ts');
  const { issueInvoices, invoiceFor } = await mod(head, 'invoicing/invoices.ts');
  const order = await paidOrder(
    head,
    'b15@probe.example',
    [{ sku: 'PEN-06', quantity: 1 }],
    day('2026-11-30T09:00:00Z'),
  );
  issueInvoices(day('2026-11-30T09:01:00Z'));
  assert.equal(invoiceFor(order.id).issuedAt.getUTCFullYear(), 2026);
  runRetention(day('2036-12-31T23:59:00Z'));
  assert.ok(invoiceFor(order.id), 'deleted too early');
  runRetention(day('2037-01-01T00:00:00Z'));
  assert.equal(invoiceFor(order.id), undefined);
});
