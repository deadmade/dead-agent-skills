// The paths the documents name in backticks must be files that are there: a moved or removed file otherwise stays named.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { vendoredPath } from './test.mjs';

// docs/ without run folders and reports, the documents at the top, and our READMEs.
const DOCUMENTS = /^(?:docs\/(?!features\/|audits\/).+|[^/]+|(?:plugins|tools)\/(?!.*\/fixtures\/).*README)\.md$/;

// A whole code span holding a path with a folder, with an optional `./` before it and line or range after it.
const NAMED_PATH = /(?<!`)`(?:\.\/)?([\w.@-]+(?:\/[\w.@-]+)+\/?|[\w.@-]+\/)(?::\d+(?:-\d+)?)?`(?!`)/g;

// Beginnings of paths that may name nothing here.
const MAY_BE_MISSING = [
  // Built here.
  '.agents/',
  '.claude-plugin/',
  'lib/',
  'node_modules/',
  'reports/',
  // Another program's or repository's.
  '.antigravity-plugin/',
  '.claude/',
  '.codex-plugin/',
  'agents/openai.yaml',
  'chrome/',
  'rules/AGENTS.md',
];

// One line per path in a document that names nothing, and per entry of `mayBeMissing` that no document needs.
export function pathProblems(root, tracked, mayBeMissing = MAY_BE_MISSING) {
  const vendored = vendoredPath(root);
  const files = tracked.filter((path) => existsSync(join(root, path)));
  const topFolders = new Set(files.filter((path) => path.includes('/')).map((path) => path.split('/')[0]));
  // Every file and folder, by its full path and by each ending that starts at a folder.
  const there = new Set();
  for (const file of files) {
    const parts = file.split('/');
    for (let start = 0; start < parts.length; start++)
      for (let end = start + 1; end <= parts.length; end++) there.add(parts.slice(start, end).join('/'));
  }

  const problems = [];
  const needed = new Set();
  for (const document of files.filter((path) => DOCUMENTS.test(path) && !vendored(path))) {
    const lines = readFileSync(join(root, document), 'utf8').split('\n');
    for (const [index, line] of lines.entries()) {
      for (const [, path] of line.matchAll(NAMED_PATH)) {
        const parts = path.split('/');
        const counts =
          /\.[a-z]\w*$/i.test(path) || (topFolders.has(parts[0]) && (path.endsWith('/') || path.endsWith('/LICENSE')));
        if (!counts || parts.includes('..') || there.has(path.replace(/\/$/, ''))) continue;
        const exception = mayBeMissing.find((entry) => path.startsWith(entry));
        if (exception) needed.add(exception);
        else problems.push(`${document}:${index + 1}: ${path} names no file`);
      }
    }
  }
  for (const entry of mayBeMissing)
    if (!needed.has(entry))
      problems.push(`scripts/doc-paths.mjs: no document needs ${entry} in MAY_BE_MISSING: remove it`);
  return problems;
}
