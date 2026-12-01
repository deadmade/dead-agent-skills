#!/usr/bin/env node
// Checks that every verbatim quote in requirements.md appears in the saved document.md.
// Usage: node quotes.mjs <requirements.md> <document.md>. Exit 0 all found, 1 problems printed, 2 a file can't be read.
import { readFileSync, realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// What a page export or a copy-paste changes without changing the words: both sides go through this before comparing.
export function normalise(text) {
  // shortcut: drops every *, _ and backtick, not only emphasis, so foo_bar equals foobar; upgrade if a real quote needs them
  return text
    .normalize('NFKC')
    .replace(/[“”„]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/[–—]/g, '-')
    .replace(/\[([^[\]]*)\]\([^()]*\)/g, '$1')
    .replace(/\\([!-/:-@[-`{-~])/g, '$1')
    .replace(/\|/g, ' ')
    .replace(/[*_`]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

// `## REQ-01: name`, then the `>` lines of the quote, up to the next heading of any level.
const REQUIREMENT = /^##\s+(REQ-\d+)(?=[\s:]|$)/;
// Any heading, or a bold line naming a requirement, ends the one before it.
const BOUNDARY = /^(#{1,6}\s|(\*\*|__)\W*req[-_\s]?\d)/i;

export function parseRequirements(md) {
  const found = [];
  let current;
  for (const line of md.split(/\r?\n/)) {
    if (BOUNDARY.test(line)) {
      const id = REQUIREMENT.exec(line)?.[1];
      current = id && { id, quote: [] };
      if (current) found.push(current);
    } else if (current && line.startsWith('>')) current.quote.push(line.replace(/^>\s?/, ''));
  }
  return found.map((r) => ({ ...r, quote: r.quote.join(' ').trim() }));
}

export function quoteProblems(requirementsMd, documentMd) {
  const doc = normalise(documentMd);
  const problems = [];
  // A requirement in another form would otherwise be skipped silently, and its quote never checked.
  let inRequirement = false;
  requirementsMd.split(/\r?\n/).forEach((line, i) => {
    const id = `line ${i + 1}`;
    if (BOUNDARY.test(line)) {
      inRequirement = REQUIREMENT.test(line);
      if (!inRequirement && /\breq[-_\s]?\d/i.test(line))
        problems.push({ id, problem: 'not a "## REQ-NN" heading', quote: line });
    } else if (line.startsWith('>') && !inRequirement) {
      problems.push({ id, problem: 'quote outside a requirement', quote: line });
    }
  });
  const seen = new Set();
  for (const { id, quote } of parseRequirements(requirementsMd)) {
    if (seen.has(id)) problems.push({ id, problem: 'duplicate id', quote });
    seen.add(id);
    const wanted = normalise(quote);
    if (!wanted) problems.push({ id, problem: 'no quote', quote });
    else if (!doc.includes(wanted)) problems.push({ id, problem: 'not in document', quote });
  }
  return problems;
}

export function main(argv, io) {
  let requirementsMd, documentMd;
  try {
    requirementsMd = io.readFile(argv[0]);
    documentMd = io.readFile(argv[1]);
  } catch (e) {
    io.out(`cannot read: ${e.message}`);
    return 2;
  }
  const problems = quoteProblems(requirementsMd, documentMd);
  if (problems.length === 0) {
    io.out(`all ${parseRequirements(requirementsMd).length} quotes found`);
    return 0;
  }
  for (const { id, problem, quote } of problems) io.out(`${id}: ${problem}: "${quote}"`);
  return 1;
}

// realpath: run through a symlinked folder, argv[1] keeps the link while import.meta.url resolves it.
if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exit(main(process.argv.slice(2), { readFile: (p) => readFileSync(p, 'utf8'), out: console.log }));
}
