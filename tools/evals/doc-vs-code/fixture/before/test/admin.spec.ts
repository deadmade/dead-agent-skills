import { test } from 'node:test';
import assert from 'node:assert/strict';
import { importPriceList } from '../src/admin/price-import.ts';
import { changePrice, priceHistory } from '../src/admin/prices.ts';
import { priceOf } from '../src/catalogue/catalogue.ts';
import { OrderError } from '../src/errors.ts';

const now = new Date('2026-01-31T08:00:00Z');

test('an admin changes a price', () => {
  changePrice('mara', 'BAG-04', 10_90, now);
  assert.equal(priceOf('BAG-04'), 10_90);
});

test('a price change is kept in the history', () => {
  changePrice('mara', 'NTB-07', 8_50, now);
  assert.deepEqual(priceHistory('NTB-07'), [{ sku: 'NTB-07', from: 7_90, to: 8_50, by: 'mara', at: now }]);
});

test("support staff can't change prices", () => {
  assert.throws(() => changePrice('jon', 'PEN-06', 1_00, now), OrderError);
  assert.equal(priceOf('PEN-06'), 2_50);
});

test('an admin uploads a price list', () => {
  assert.equal(importPriceList('mara', 'sku,price\nPST-12,16.90\nKEY-13,"6,50"\n'), 2);
  assert.equal(priceOf('PST-12'), 16_90);
  assert.equal(priceOf('KEY-13'), 6_50);
});
