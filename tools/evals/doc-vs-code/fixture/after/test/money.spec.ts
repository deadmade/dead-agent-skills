import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatEur, formatEurDe, parseEur } from '../src/money.ts';

test('formats cents as euros', () => {
  assert.equal(formatEur(12_90), '12.90 EUR');
  assert.equal(formatEur(5), '0.05 EUR');
  assert.equal(formatEur(-5_00), '-5.00 EUR');
  assert.equal(formatEurDe(12_90), '12,90 €');
});

test('reads euros back as cents', () => {
  assert.equal(parseEur('12.90'), 12_90);
  assert.equal(parseEur('12,9'), 12_90);
  assert.equal(parseEur('12 EUR'), 12_00);
  assert.throws(() => parseEur('twelve'), RangeError);
});
