import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MINUTE } from '../src/clock.ts';
import { RateLimitError } from '../src/errors.ts';
import { checkRateLimit } from '../src/rate-limit.ts';

const now = new Date('2026-01-22T15:00:00Z');

function tryOrder(key: string, at: Date): boolean {
  try {
    checkRateLimit(key, at);
    return true;
  } catch (err) {
    assert.ok(err instanceof RateLimitError);
    return false;
  }
}

test('a burst of orders is throttled', () => {
  const results = Array.from({ length: 20 }, () => tryOrder('burst@example.com', now));
  assert.ok(results.includes(false));
  assert.equal(results[0], true);
});

test('a minute later the customer can order again', () => {
  for (let i = 0; i < 20; i++) tryOrder('again@example.com', now);
  assert.equal(tryOrder('again@example.com', now), false);
  assert.equal(tryOrder('again@example.com', new Date(now.getTime() + MINUTE)), true);
});
