import { test } from 'node:test';
import assert from 'node:assert/strict';
import { payOutRefunds, payoutsByDay, payoutsFor, setProvider } from '../src/payouts.ts';
import { pendingRefunds, queueRefund } from '../src/refunds.ts';

const morning = new Date('2026-01-07T06:00:00Z');
const evening = new Date('2026-01-07T18:00:00Z');

test('queued refunds are paid out and leave the queue', () => {
  setProvider((refund) => `BANK-${refund.cents}`);
  queueRefund('ORD-0000AAAA', 12_90, morning);
  queueRefund('ORD-0000BBBB', 4_90, morning);
  assert.equal(payOutRefunds(evening), 2);
  assert.deepEqual(pendingRefunds(), []);
  assert.deepEqual(payoutsFor('ORD-0000AAAA'), [
    { orderId: 'ORD-0000AAAA', cents: 12_90, reference: 'BANK-1290', paidAt: evening },
  ]);
});

test('payouts add up per day', () => {
  queueRefund('ORD-0000CCCC', 1_00, evening);
  payOutRefunds(new Date('2026-01-08T06:00:00Z'));
  assert.deepEqual(payoutsByDay(), [
    { day: '2026-01-07', payouts: 2, cents: 17_80 },
    { day: '2026-01-08', payouts: 1, cents: 1_00 },
  ]);
});

test('a negative refund is refused', () => {
  assert.throws(() => queueRefund('ORD-0000DDDD', -1, morning), RangeError);
});
