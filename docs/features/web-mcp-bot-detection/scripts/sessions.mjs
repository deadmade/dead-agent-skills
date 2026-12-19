// Extract every web-mcp tool call from Claude Code transcripts (paths on stdin), pair it with its result,
// and write one JSON line per call: tool, input, ms, error flag, result head and web-mcp's notes.
import fs from 'node:fs';
import readline from 'node:readline';
const files = fs.readFileSync(0, 'utf8').split('\n').filter(Boolean);
const out = fs.createWriteStream(process.argv[2]);
const seen = new Set();
const PREFIX = 'mcp__plugin_web-mcp_web__';
for (const f of files) {
  const uses = new Map();
  const rl = readline.createInterface({ input: fs.createReadStream(f), crlfDelay: Infinity });
  for await (const line of rl) {
    if (!line.includes('web-mcp') && !line.includes('tool_result')) continue;
    let o;
    try {
      o = JSON.parse(line);
    } catch {
      continue;
    }
    const c = o?.message?.content;
    if (!Array.isArray(c)) continue;
    for (const b of c) {
      if (o.type === 'assistant' && b.type === 'tool_use' && b.name?.startsWith(PREFIX)) {
        uses.set(b.id, { tool: b.name.slice(PREFIX.length), input: b.input, at: o.timestamp, file: f, cwd: o.cwd });
      } else if (o.type === 'user' && b.type === 'tool_result' && uses.has(b.tool_use_id) && !seen.has(b.tool_use_id)) {
        seen.add(b.tool_use_id);
        const u = uses.get(b.tool_use_id);
        let text =
          typeof b.content === 'string'
            ? b.content
            : (b.content ?? [])
                .filter((x) => x.type === 'text')
                .map((x) => x.text)
                .join('\n');
        const closer = text.lastIndexOf('<</untrusted-');
        const notes = closer >= 0 ? text.slice(text.indexOf('>>', closer) + 2).trim() : '';
        out.write(
          JSON.stringify({
            id: b.tool_use_id,
            ...u,
            ms: Date.parse(o.timestamp) - Date.parse(u.at),
            err: !!b.is_error,
            len: text.length,
            head: text.slice(0, 400),
            notes: notes.slice(0, 1500),
            tail: closer < 0 ? text.slice(-600) : '',
          }) + '\n',
        );
      }
    }
  }
}
out.end();
