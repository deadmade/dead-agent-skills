// The `files` fence of a spec or plan: one file per line (`+ ~ -` and a path, or `> <from> -> <to>`), symbol lines
// indented under it and `<a> uses <b>` lines. No imports: the gate page reads it without loading check.mjs, which
// spawns processes.

// `<+|~|-> <name>` or `> <a> -> <b>`, then optionally two or more spaces and the why.
const ITEM = /^(?:([+~-])\s+(\S+)|>\s+(\S+)\s+->\s+(\S+))(?:\s{2,}(\S.*))?$/;
const USES = /^(\S+)\s+uses\s+(\S+)$/;

// File lines, the symbol lines indented under each and unindented `<a> uses <b>` lines. Throws on any other line and
// on a `uses` whose first path is not a file of the block; the caller checks the second path.
export function parseFilesBlock(text) {
  const entries = [];
  const relations = [];
  let fileIndent;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const indent = raw.length - raw.trimStart().length;
    // The first line is a file line, whatever its indent; a symbol line is indented deeper than its file line.
    const symbol = indent > fileIndent;
    const uses = !symbol && line.match(USES);
    if (uses) {
      relations.push(uses);
      continue;
    }
    const m = line.match(ITEM);
    const bad = () => new Error(`bad files line (use / in paths, no spaces): ${line}`);
    if (!m) throw bad();
    const [, marker = '>', name, from, to, why] = m;
    if ([to, symbol ? undefined : (name ?? from)].some((p) => p?.includes('\\'))) throw bad();
    if (symbol) entries.at(-1).symbols.push({ marker, name: name ?? from, ...(why && { why }), ...(to && { to }) });
    else {
      fileIndent = indent;
      entries.push({ marker, path: name ?? to, ...(from && { from }), ...(why && { why }), symbols: [], uses: [] });
    }
  }
  for (const [line, a, b] of relations) {
    const source = entries.find((e) => e.path === a);
    if (!source) throw new Error(`uses names a path not in the block: ${line}`);
    source.uses.push(b);
  }
  return entries;
}

// A plan task's Files verb -> its marker in a files fence.
export const MARKER = { Create: '+', Modify: '~', Delete: '-' };
