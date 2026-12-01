import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkCountry, shippingFee } from '../src/shipping.ts';
import { ValidationError } from '../src/validation.ts';

test('shipping costs 4.90 EUR below 50.00 EUR and nothing from there', () => {
  assert.equal(shippingFee(4999), 490);
  assert.equal(shippingFee(5000), 0);
});

test('ships to Germany, Austria and Switzerland', () => {
  for (const country of ['DE', 'AT', 'CH']) assert.doesNotThrow(() => checkCountry(country));
  for (const country of ['FR', 'NL']) assert.throws(() => checkCountry(country), ValidationError);
});
