// Writes accents.html: each accent candidate on the Paper base, light and dark side by side.
import { writeFileSync } from 'node:fs';
import { ACCENTS } from './accents.mjs';
import { PALETTES } from './palettes.mjs';

const vars = (base, a) =>
  Object.entries({ ...base, ...a.status })
    .filter(([k]) => k !== 'dept' && k !== 'accent')
    .map(([k, v]) => `--${k}:${v}`)
    .concat([
      `--fill:${a.fill}`,
      `--on:${a.on}`,
      `--atext:${a.text}`,
      `--soft:${a.soft}`,
      `--aline:${a.line ?? a.fill}`,
    ])
    .concat(base.dept.flatMap(([f, s], i) => [`--d${i}f:${f}`, `--d${i}s:${s}`]))
    .join(';');

const flow = (id) => `<svg viewBox="0 0 330 64" role="img" aria-label="three boxes joined by arrows">
  <defs><marker id="ah-${id}" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 8 4 0 8z" style="fill:var(--edge)"/></marker></defs>
  <g class="box"><rect x="1" y="12" width="88" height="40" rx="6"/><text x="45" y="32">Theme</text></g>
  <g class="box key"><rect x="121" y="12" width="88" height="40" rx="6"/><text x="165" y="32">Check</text></g>
  <g class="box"><rect x="241" y="12" width="88" height="40" rx="6"/><text x="285" y="32">Pages</text></g>
  <path class="arrow" d="M90 32h29" marker-end="url(#ah-${id})"/><path class="arrow hot" d="M210 32h29" marker-end="url(#ah-${id})"/>
</svg>`;

const sample = (base, a, mode, id) => `<div class="panel" style="${vars(base, a)}">
  <div class="tabs"><span class="on">Spec</span><span>Plan</span><span>Files</span><span class="mode">${mode}</span></div>
  <h3>Shared theme <span class="chip">2 open</span></h3>
  <p>One look for every page. Read the <a href="#">prior-art report</a> before the gate.</p>
  <table><tbody>
    <tr><td class="add">+</td><td>theme.json</td><td class="muted">new</td></tr>
    <tr class="sel"><td class="mod">~</td><td>render.mjs</td><td class="muted">changed</td></tr>
    <tr><td class="del">−</td><td>old-colours.mjs</td><td class="muted">gone</td></tr>
    <tr><td class="move">›</td><td>picture.mjs</td><td class="muted">moved</td></tr>
  </tbody></table>
  ${flow(id)}
  <div class="form"><input value="api.example.test" aria-label="host" class="focus"><button>Approve</button></div>
</div>`;

const sections = Object.entries(ACCENTS)
  .map(
    ([id, a], i) => `<section>
  <header><h2><span class="sw" style="background:${a.light.fill}"></span><span class="sw" style="background:${a.dark.fill}"></span> ${i + 1}. ${a.name}</h2><p>${a.blurb}</p></header>
  <div class="pair">${sample(PALETTES.paper.light, a.light, 'light', id + 'l')}${sample(PALETTES.paper.dark, a.dark, 'dark', id + 'd')}</div>
</section>`,
  )
  .join('\n');

const html = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Accent colours</title>
<style>
:root{color-scheme:light dark;--c-text:#222;--c-muted:#5c5c5c;--c-line:#ddd;
  --sans:system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",sans-serif;--mono:ui-monospace,"SF Mono",Menlo,Consolas,"Liberation Mono",monospace}
@media (prefers-color-scheme:dark){:root{--c-text:#e6e6e6;--c-muted:#a6a6a6;--c-line:#333}}
*{box-sizing:border-box}
body{margin:0;color:var(--foreground,var(--c-text));font:15px/1.5 var(--sans)}
main{max-width:1080px;margin:0 auto;padding:8px 0 16px}
h1{font-size:24px;margin:0 0 6px;letter-spacing:-.01em}
.intro{color:var(--muted-foreground,var(--c-muted));margin:0 0 24px;max-width:62ch}
section{margin:0 0 32px;padding-top:20px;border-top:1px solid var(--border,var(--c-line))}
section header{margin-bottom:12px}
h2{font-size:19px;margin:0;display:flex;align-items:center;gap:4px}
h2 .sw{width:18px;height:18px;border-radius:50%;display:inline-block}
h2 .sw+.sw{margin-left:-8px;margin-right:6px;outline:2px solid var(--background,transparent)}
section header p{margin:2px 0 0;color:var(--muted-foreground,var(--c-muted))}
.pair{display:grid;grid-template-columns:1fr 1fr;gap:12px}
@media (max-width:600px){.pair{grid-template-columns:1fr}}

.panel{background:var(--bg);color:var(--text);border-radius:10px;padding:14px 20px 20px;border:1px solid var(--line);font:15px/1.55 var(--sans);min-width:0}
.tabs{display:flex;gap:16px;border-bottom:1px solid var(--line);margin:0 0 12px;font-size:13px;color:var(--muted)}
.tabs span{padding:4px 0 7px}
.tabs .on{color:var(--text);font-weight:600;box-shadow:inset 0 -2px var(--aline)}
.tabs .mode{margin-left:auto;font:600 11px var(--sans);text-transform:uppercase;letter-spacing:.08em;align-self:center;padding:0}
.panel h3{margin:0 0 6px;font-size:18px;letter-spacing:-.01em;display:flex;align-items:center;gap:8px}
.chip{font:600 12px var(--sans);color:var(--atext);background:var(--soft);padding:2px 8px;border-radius:99px}
.panel p{margin:0 0 6px}
.panel a{color:var(--atext);text-underline-offset:2px}
.muted{color:var(--muted)}
.add{color:var(--add)}.mod{color:var(--mod)}.del{color:var(--del)}.move{color:var(--move)}
.panel table{width:100%;border-collapse:collapse;margin:12px 0;font:13px var(--mono);background:var(--surface);border-radius:6px;overflow:hidden}
.panel td{padding:5px 10px;border-top:1px solid var(--line)}
.panel tr:first-child td{border-top:0}
.panel tr.sel td{background:var(--soft)}
.panel tr.sel td:first-child{box-shadow:inset 3px 0 var(--aline)}
.panel td:first-child{width:24px;font-weight:700;text-align:center}
.panel td:last-child{text-align:right;font-family:var(--sans)}
.panel svg{display:block;width:100%;height:auto;margin:8px 0 12px}
.box rect{fill:var(--surface);stroke:var(--edge);stroke-width:1.2}
.box.key rect{stroke:var(--aline);stroke-width:2.2}
.box text{fill:var(--text);font:600 13px var(--sans);text-anchor:middle;dominant-baseline:middle}
.arrow{fill:none;stroke:var(--edge);stroke-width:1.4}
.arrow.hot{stroke:var(--aline);stroke-width:2}
.form{display:flex;gap:8px}
.form input{flex:1;min-width:0;height:36px;padding:0 10px;font:14px var(--sans);color:var(--text);background:var(--bg);border:1px solid var(--edge);border-radius:6px}
.form input.focus{outline:2px solid var(--aline);outline-offset:1px}
.form button{height:36px;padding:0 16px;font:600 14px var(--sans);color:var(--on);background:var(--fill);border:0;border-radius:6px}
</style>
<main>
<h1>One accent colour, round two</h1>
<p class="intro">Each accent on the Paper base, light and dark: the selected tab, a count chip, a link, the selected row, the key box and main arrow of a graph, a focused field and the main button. Everything else stays grey. No pink this time. Where an accent shares a hue with a status mark, that mark moves to another colour. Every pair passes contrast in both modes.</p>
${sections}
</main></html>`;

writeFileSync(new URL('./accents.html', import.meta.url), html);
console.log('wrote accents.html');
