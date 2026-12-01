import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ValidationError } from '../src/errors.ts';
import { isSubscribed, pastIssues, sendNewsletter, subscribe, subscribersCsv } from '../src/mail/newsletter.ts';
import { mailsTo } from '../src/mail/outbox.ts';

const monday = new Date('2026-01-05T08:00:00Z');
const tuesday = new Date('2026-01-06T08:00:00Z');

test('a subscriber is found under any spelling of the address', () => {
  subscribe('Greta@Example.com', monday);
  assert.ok(isSubscribed('greta@example.com'));
  subscribe('greta@EXAMPLE.com', tuesday);
  assert.equal(subscribersCsv(), 'email,since\nGreta@Example.com,2026-01-05\n');
});

test('an issue goes to every subscriber with a footer', () => {
  subscribe('hugo@example.com', tuesday);
  assert.equal(sendNewsletter('Winter sale', 'Hoodies are back.', tuesday), 2);
  const [mail] = mailsTo('hugo@example.com');
  assert.equal(mail.subject, 'Winter sale');
  assert.match(mail.body, /^Hoodies are back\.\n\n--\n2026-01-06$/);
});

test('the archive keeps every issue, newest first', () => {
  sendNewsletter('Spring preview', 'New colours.', new Date('2026-01-20T08:00:00Z'));
  assert.deepEqual(
    pastIssues().map((i) => [i.subject, i.recipients]),
    [
      ['Spring preview', 2],
      ['Winter sale', 2],
    ],
  );
});

test('an empty issue is refused', () => {
  assert.throws(() => sendNewsletter(' ', 'text', tuesday), ValidationError);
});
