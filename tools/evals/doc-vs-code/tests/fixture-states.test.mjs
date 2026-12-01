// Probes the built repository's behaviour behind each claim in answers.json, so a code change that moves a claim's
// state fails here before any run. Lives outside fixture/ so no run sees it.
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { startSync, which } from '../../../installer/system/proc.ts';

// Importing proc.ts loads ui.ts, whose SIGTERM and SIGHUP handlers would keep a kill from stopping the test run.
for (const signal of ['SIGTERM', 'SIGHUP']) process.removeAllListeners(signal);

const HERE = join(import.meta.dirname, '..');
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
  run(process.execPath, [join(HERE, 'build-fixture.mjs'), head], HERE);
  const git = which('git');
  assert.ok(git, 'git is not on PATH');
  run(git, ['-c', 'core.hooksPath=/dev/null', 'worktree', 'add', '-q', '--detach', first, 'HEAD~2'], head);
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
