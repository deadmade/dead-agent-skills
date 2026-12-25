// Reads a JSON array of Mermaid diagrams on stdin; prints a JSON array on stdout, one object per diagram:
// { ok, type, error?, nodes?, edges?, orphans?, pictures?, participants? }. It changes Function.prototype for Mermaid, so check.mjs
// runs it in a process of its own.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import vm from 'node:vm';

const MERMAID = join(import.meta.dirname, '../../../lib/mermaid.min.js');

// Mermaid reads DOMPurify's functions off a factory that stays bare without a page, asks window.CSS for the colour of a
// sequence diagram's box, and looks up the element that a sequence diagram's `details` line names.
for (const [name, value] of Object.entries({ sanitize: String, addHook() {} }))
  Object.defineProperty(Function.prototype, name, { value, writable: true, configurable: true });
vm.runInThisContext(readFileSync(MERMAID, 'utf8'), 'mermaid.min.js');
globalThis.window = { CSS: { supports: () => true } };
globalThis.document = { getElementById: () => null };
console.log = console.error;
const { mermaid } = globalThis;
mermaid.initialize({ startOnLoad: false });

// Mermaid's message ends in a source excerpt with a caret line; one line keeps the checker's output to one line.
const oneLine = (e) =>
  String(e?.message ?? e)
    .split('\n')
    .filter((l) => l.trim() && !/^-*\^$/.test(l))
    .join(' ');

async function inspect(text) {
  try {
    const { type, db } = await mermaid.mermaidAPI.getDiagramFromText(text);
    const out = { ok: true, type };
    if (type.startsWith('flowchart')) {
      const edges = db.getEdges();
      const linked = new Set(edges.flatMap((e) => [e.start, e.end]));
      const vertices = db.getVertices();
      const ids = [...vertices.keys()];
      Object.assign(out, { nodes: ids.length, edges: edges.length, orphans: ids.filter((id) => !linked.has(id)) });
      // The drawing loads nothing from outside the page, so only an embedded picture can show.
      const pictures = ids.flatMap((id) => {
        const address = vertices.get(id).img;
        return address && !address.startsWith('data:') ? [{ id, address }] : [];
      });
      if (pictures.length) out.pictures = pictures;
    } else if (type === 'sequence') out.participants = db.getActors().size;
    return out;
  } catch (e) {
    return { ok: false, error: oneLine(e) };
  }
}

let input = '';
for await (const chunk of process.stdin) input += chunk;
const results = [];
for (const text of JSON.parse(input)) results.push(await inspect(text));
process.stdout.write(JSON.stringify(results));
