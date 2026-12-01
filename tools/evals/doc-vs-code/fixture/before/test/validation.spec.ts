import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ValidationError } from '../src/errors.ts';
import { validateLine } from '../src/validation.ts';

test('a quantity must be a whole number from 1 to 99', () => {
  for (const quantity of [0, 100, 1.5]) {
    assert.throws(() => validateLine({ sku: 'MUG-01', quantity }), ValidationError, `quantity ${quantity}`);
  }
  for (const quantity of [1, 99]) validateLine({ sku: 'MUG-01', quantity });
});

test('a SKU must be in the catalogue', () => {
  assert.throws(() => validateLine({ sku: 'NOPE-00', quantity: 1 }), ValidationError);
});
