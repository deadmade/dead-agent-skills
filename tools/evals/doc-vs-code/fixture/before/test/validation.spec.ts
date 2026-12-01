import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateQuantity, ValidationError } from '../src/validation.ts';

test('accepts whole quantities up to 99', () => {
  for (const quantity of [1, 2, 99]) assert.doesNotThrow(() => validateQuantity(quantity));
});

test('rejects quantities over 99', () => {
  for (const quantity of [100, 250]) assert.throws(() => validateQuantity(quantity), ValidationError);
});

test('rejects fractional quantities', () => {
  assert.throws(() => validateQuantity(1.5), ValidationError);
});
