import { test } from 'node:test';
import assert from 'node:assert/strict';
import { main, quoteProblems } from '../scripts/quotes.mjs';

const req = (id, quote, name = 'a claim') =>
  [
    `## ${id}: ${name}`,
    '',
    'Location: Design > Retries',
    'Found by: A, B',
    '',
    ...quote.split('\n').map((l) => `> ${l}`),
    '',
  ].join('\n');
const reqs = (...blocks) => ['# Requirements', '', ...blocks].join('\n');

test('a verbatim quote is found', () => {
  const doc = '# Design\n\nThe service retries three times.\n';
  assert.deepEqual(quoteProblems(reqs(req('REQ-01', 'The service retries three times.')), doc), []);
});

test('a quote wrapped over several > lines is found', () => {
  const doc = 'The service retries\nthree times\nthen stops.';
  assert.deepEqual(quoteProblems(reqs(req('REQ-01', 'The service retries three\ntimes then stops.')), doc), []);
});

test('export noise is forgiven', () => {
  const doc = 'Retries “three” times – then **stops**';
  assert.deepEqual(quoteProblems(reqs(req('REQ-01', 'Retries "three" times - then stops')), doc), []);
});

test('a table cell and link text are forgiven', () => {
  const doc = ['| Setting | Value |', '| --- | --- |', '| Retry limit | [three](x.md) |'].join('\n');
  assert.deepEqual(quoteProblems(reqs(req('REQ-01', 'Retry limit three')), doc), []);
});

test('a Markdown backslash escape is forgiven', () => {
  const doc = 'max\\_retries is 3';
  assert.deepEqual(quoteProblems(reqs(req('REQ-01', 'max_retries is 3')), doc), []);
});

test('a changed word is not in the document', () => {
  const doc = 'Retries three times then stops';
  const problems = quoteProblems(reqs(req('REQ-01', 'Retries four times')), doc);
  assert.deepEqual(problems, [{ id: 'REQ-01', problem: 'not in document', quote: 'Retries four times' }]);
});

test('a requirement without a quote and a repeated id are problems', () => {
  const doc = 'Retries three times';
  const md = reqs(
    req('REQ-01', 'Retries three times'),
    '## REQ-02: no quote\n\nLocation: Design\nFound by: A\n',
    req('REQ-01', 'Retries three times'),
  );
  assert.deepEqual(quoteProblems(md, doc), [
    { id: 'REQ-02', problem: 'no quote', quote: '' },
    { id: 'REQ-01', problem: 'duplicate id', quote: 'Retries three times' },
  ]);
});

test('main exits 0 on an empty list, 1 on a problem and 2 on an unreadable file', () => {
  const run = (files) => {
    const lines = [];
    const io = {
      readFile: (path) => {
        if (!(path in files)) throw new Error(`ENOENT: ${path}`);
        return files[path];
      },
      out: (line) => lines.push(line),
    };
    return { code: main(['r.md', 'd.md'], io), lines };
  };

  assert.deepEqual(run({ 'r.md': '# Requirements\n', 'd.md': 'text' }), { code: 0, lines: ['all 0 quotes found'] });
  assert.deepEqual(run({ 'r.md': reqs(req('REQ-01', 'Retries three times')), 'd.md': 'Retries three times' }), {
    code: 0,
    lines: ['all 1 quotes found'],
  });
  assert.deepEqual(run({ 'r.md': reqs(req('REQ-01', 'Retries four times')), 'd.md': 'Retries three times' }), {
    code: 1,
    lines: ['REQ-01: not in document: "Retries four times"'],
  });
  const missing = run({ 'r.md': '# Requirements\n' });
  assert.equal(missing.code, 2);
  assert.equal(missing.lines.length, 1);
});
