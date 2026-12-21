// Writes palettes.html: each candidate palette as the same small sample, light and dark side by side.
import { writeFileSync } from 'node:fs';
import { PALETTES } from './palettes.mjs';

const vars = (c) =>
  Object.entries(c)
    .filter(([k]) => k !== 'dept')
    .map(([k, v]) => `--${k}:${v}`)
    .concat(c.dept.flatMap(([f, s], i) => [`--d${i}f:${f}`, `--d${i}s:${s}`]))
    .join(';');

const flow = `<svg viewBox="0 0 330 74" role="img" aria-label="three boxes joined by arrows">
  <defs><marker id="ah" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 8 4 0 8z" style="fill:var(--edge)"/></marker></defs>
  <g class="box"><rect x="1" y="17" width="88" height="40" rx="6"/><text x="45" y="41">Theme</text></g>
  <g class="box key"><rect x="121" y="17" width="88" height="40" rx="6"/><text x="165" y="41">Check</text></g>
  <g class="box new"><rect x="241" y="17" width="88" height="40" rx="6"/><text x="285" y="41">Pages</text></g>
  <path class="arrow" d="M90 37h29" marker-end="url(#ah)"/><path class="arrow" d="M210 37h29" marker-end="url(#ah)"/>
</svg>`;

const bpmn = `<svg viewBox="0 0 330 112" role="img" aria-label="two lanes of a process">
  <rect x="1" y="1" width="328" height="54" class="lane"/><rect x="1" y="57" width="328" height="54" class="lane"/>
  <text x="12" y="32" class="lanelabel">Sales</text><text x="12" y="88" class="lanelabel">Stock</text>
  <rect x="70" y="11" width="92" height="34" rx="7" style="fill:var(--d0f);stroke:var(--d0s)" class="task"/><text x="116" y="32" class="tt">Take order</text>
  <rect x="210" y="67" width="92" height="34" rx="7" style="fill:var(--d1f);stroke:var(--d1s)" class="task"/><text x="256" y="88" class="tt">Pack it</text>
  <path class="arrow" d="M162 28h24v56h22" marker-end="url(#ah)"/>
</svg>`;

const sample = (c, mode) => `<div class="panel" style="${vars(c)}">
  <div class="mode">${mode}</div>
  <h3>Shared theme: spec</h3>
  <p>One look for every page. Read the <a href="#">prior-art report</a> or run <code>npm test</code> to check it.</p>
  <p class="muted">Muted text, for hints and secondary lines.</p>
  <table><tbody>
    <tr><td class="add">+</td><td>tools/theme/theme.json</td><td class="muted">new</td></tr>
    <tr><td class="mod">~</td><td>render.mjs</td><td class="muted">changed</td></tr>
    <tr><td class="del">−</td><td>old-colours.mjs</td><td class="muted">gone</td></tr>
    <tr><td class="move">›</td><td>picture.mjs</td><td class="muted">moved</td></tr>
  </tbody></table>
  ${flow}
  ${bpmn}
  <div class="dots">${c.dept.map((_, i) => `<span style="background:var(--d${i}f);border-color:var(--d${i}s)"></span>`).join('')}<small class="muted">diagram fills</small></div>
  <div class="form"><input value="api.example.test" aria-label="host"><button>Send</button></div>
  <pre class="term"><span class="add">+ mcp-azure</span>  <span class="muted">installed</span>
<span class="mod">~ flows</span>      <span class="muted">updated</span></pre>
</div>`;

const swatches = (c) =>
  ['bg', 'surface', 'line', 'edge', 'text', 'muted', 'accent', 'add', 'mod', 'del', 'move']
    .map((k) => `<span title="${k} ${c[k]}" style="background:${c[k]}"></span>`)
    .join('');

const sections = Object.values(PALETTES)
  .map(
    (p, i) => `<section>
  <header><h2><span class="num">${String.fromCharCode(65 + i)}</span> ${p.name}</h2><p>${p.blurb}</p>
  <div class="sw"><div>${swatches(p.light)}</div><div>${swatches(p.dark)}</div></div></header>
  <div class="pair">${sample(p.light, 'light')}${sample(p.dark, 'dark')}</div>
</section>`,
  )
  .join('\n');

const html = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Calm palettes</title>
<style>
:root{color-scheme:light dark;--c-bg:#f4f4f4;--c-text:#222;--c-muted:#5c5c5c;--c-line:#ddd;
  --sans:system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",sans-serif;--mono:ui-monospace,"SF Mono",Menlo,Consolas,"Liberation Mono",monospace}
@media (prefers-color-scheme:dark){:root{--c-bg:#1b1b1b;--c-text:#e6e6e6;--c-muted:#a6a6a6;--c-line:#333}}
*{box-sizing:border-box}
body{margin:0;color:var(--foreground,var(--c-text));font:15px/1.5 var(--sans)}
main{max-width:1080px;margin:0 auto;padding:8px 0 16px}
h1{font-size:24px;margin:0 0 6px;letter-spacing:-.01em}
.intro{color:var(--muted-foreground,var(--c-muted));margin:0 0 28px;max-width:62ch}
section{margin:0 0 40px;padding-top:24px;border-top:1px solid var(--c-line)}
section header{display:grid;grid-template-columns:1fr auto;gap:4px 24px;align-items:end;margin-bottom:14px}
h2{font-size:19px;margin:0}
.num{display:inline-block;width:26px;height:26px;line-height:26px;text-align:center;border-radius:50%;border:1px solid var(--c-line);font-size:14px;margin-right:6px}
section header p{grid-column:1;margin:0;color:var(--muted-foreground,var(--c-muted))}
.sw{grid-column:2;grid-row:1/3;display:grid;gap:4px}
.sw div{display:flex}
.sw span{width:18px;height:18px;border:1px solid rgb(127 127 127/.3);margin-left:-1px}
.pair{display:grid;grid-template-columns:1fr 1fr;gap:12px}
@media (max-width:600px){.pair{grid-template-columns:1fr} section header{grid-template-columns:1fr} .sw{grid-column:1;grid-row:auto}}

.panel{background:var(--bg);color:var(--text);border-radius:10px;padding:18px 20px 20px;border:1px solid var(--line);font:15px/1.55 var(--sans);min-width:0}
.mode{font:600 11px var(--sans);text-transform:uppercase;letter-spacing:.08em;color:var(--muted);margin-bottom:6px}
.panel h3{margin:0 0 6px;font-size:18px;letter-spacing:-.01em}
.panel p{margin:0 0 6px}
.panel a{color:var(--accent);text-underline-offset:2px}
.panel code{font:13px var(--mono);background:var(--surface);border:1px solid var(--line);padding:1px 5px;border-radius:4px}
.muted{color:var(--muted)}
.add{color:var(--add)}.mod{color:var(--mod)}.del{color:var(--del)}.move{color:var(--move)}
.panel table{width:100%;border-collapse:collapse;margin:12px 0;font:13px var(--mono);background:var(--surface);border-radius:6px;overflow:hidden}
.panel td{padding:5px 10px;border-top:1px solid var(--line)}
.panel tr:first-child td{border-top:0}
.panel td:first-child{width:24px;font-weight:700;text-align:center}
.panel td:last-child{text-align:right;font-family:var(--sans)}
.panel svg{display:block;width:100%;height:auto;margin:10px 0}
.box rect{fill:var(--surface);stroke:var(--edge);stroke-width:1.2}
.box.key rect{stroke:var(--accent);stroke-width:2}
.box.new rect{stroke:var(--add);stroke-dasharray:5 3;stroke-width:1.5}
.box text,.tt{fill:var(--text);font:600 13px var(--sans);text-anchor:middle;dominant-baseline:middle}
.tt{font-weight:500;font-size:12px}
.arrow{fill:none;stroke:var(--edge);stroke-width:1.4}
.lane{fill:none;stroke:var(--line)}
.lanelabel{fill:var(--muted);font:600 11px var(--sans);dominant-baseline:middle}
.task{stroke-width:1.4}
.dots{display:flex;gap:6px;align-items:center;margin:4px 0 12px}
.dots span{width:22px;height:16px;border-radius:4px;border:1.5px solid}
.dots small{margin-left:4px}
.form{display:flex;gap:8px;margin-bottom:12px}
.form input{flex:1;min-width:0;height:36px;padding:0 10px;font:14px var(--sans);color:var(--text);background:var(--bg);border:1px solid var(--edge);border-radius:6px}
.form input:focus{outline:2px solid var(--accent);outline-offset:1px}
.form button{height:36px;padding:0 16px;font:600 14px var(--sans);color:var(--bg);background:var(--accent);border:0;border-radius:6px}
.term{margin:0;padding:10px 12px;background:var(--surface);border:1px solid var(--line);border-radius:6px;font:13px/1.6 var(--mono);overflow-x:auto}
</style>
<main>
<h1>Three calm palettes</h1>
<p class="intro">The same sample in each: a page, a file list, a flow graph, a BPMN lane, a form and terminal lines. Light on the left, dark on the right. Every text colour reaches 4.5:1 and every line or border 3:1, in both modes. Mixing is fine ("Paper, but with Slate's blue").</p>
${sections}
</main></html>`;

writeFileSync(new URL('./palettes.html', import.meta.url), html);
console.log('wrote palettes.html');
