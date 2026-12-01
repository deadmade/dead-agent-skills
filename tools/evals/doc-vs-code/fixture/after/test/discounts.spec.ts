import { test } from 'node:test';
import assert from 'node:assert/strict';
import { discountPercent } from '../src/discounts.ts';
import { ValidationError } from '../src/errors.ts';

test('SPRING10 takes 10 percent off', () => {
  assert.equal(discountPercent('SPRING10'), 10);
});

test('no code means no discount', () => {
  assert.equal(discountPercent(undefined), 0);
  assert.equal(discountPercent(''), 0);
});

test('an unknown code is refused', () => {
  assert.throws(() => discountPercent('FREESTUFF'), ValidationError);
});
