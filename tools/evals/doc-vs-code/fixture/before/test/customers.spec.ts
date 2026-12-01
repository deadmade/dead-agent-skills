import { test } from 'node:test';
import assert from 'node:assert/strict';
import { customerKey, normaliseEmail } from '../src/customers.ts';
import { ValidationError } from '../src/errors.ts';

test('keeps a returning customer’s address tidy', () => {
  assert.equal(normaliseEmail(' anna@Example.COM '), 'anna@example.com');
  assert.equal(normaliseEmail('anna@example.com.'), 'anna@example.com');
});

test('the customer key ignores case', () => {
  assert.equal(customerKey('Anna@Example.com'), 'anna@example.com');
});

test('an address needs both parts', () => {
  for (const raw of ['anna', '@example.com', 'anna@']) assert.throws(() => normaliseEmail(raw), ValidationError);
});
