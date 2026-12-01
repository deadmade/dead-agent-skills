import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ValidationError } from '../src/errors.ts';
import { checkCountry, shippingFee } from '../src/shipping/shipping.ts';

test('shipping is free from 50.00 EUR', () => {
  assert.equal(shippingFee(49_99), 4_90);
  assert.equal(shippingFee(50_00), 0);
  assert.equal(shippingFee(120_00), 0);
});

test('accepts every carrier’s countries', () => {
  for (const country of ['DE', 'AT', 'CH', 'NL']) checkCountry(country);
});

test('refuses other countries', () => {
  for (const country of ['FR', 'BE']) {
    assert.throws(() => checkCountry(country), ValidationError, country);
  }
});
