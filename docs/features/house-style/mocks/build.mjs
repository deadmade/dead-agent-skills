// Throwaway: builds looks.html, one sample document in three looks, light and dark. Also prints text contrast.
import { readFileSync, writeFileSync } from 'node:fs';
const f64 = (n) => readFileSync(new URL(`fonts/${n}-normal.woff2`, import.meta.url)).toString('base64');
const LOOKS = {
  linen: {
    light: { bg: '#f1f0e9', panel: '#e6e6db', ink: '#22261f', body: '#373b33', dim: '#5b6055', line: '#cccdbf', accent: '#35593f' },
    dark: { bg: '#1a1c18', panel: '#252822', ink: '#ecebdf', body: '#d2d2c6', dim: '#a2a596', line: '#3e4239', accent: '#a5c9a4' },
  },
  plaster: {
    light: { bg: '#f6eeeb', panel: '#fffaf8', ink: '#37232a', body: '#4a363c', dim: '#755d63', line: '#e3d2ce', accent: '#8b3450' },
    dark: { bg: '#221a1d', panel: '#2e2428', ink: '#f5e8e6', body: '#decfcd', dim: '#b5a0a1', line: '#4a3a3f', accent: '#f0a3b4' },
  },
  honey: {
    light: { bg: '#f3f0ea', panel: '#fcfaf6', ink: '#1f1c18', body: '#3c3730', dim: '#635c51', line: '#cbc3b5', accent: '#875000' },
    dark: { bg: '#151310', panel: '#1f1c17', ink: '#f0ebe2', body: '#d0c9bd', dim: '#a69d8e', line: '#4a4338', accent: '#eaa945' },
  },
};
const lum = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((s, c, i) => s + c * [0.2126, 0.7152, 0.0722][i], 0);
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
for (const [n, modes] of Object.entries(LOOKS)) for (const [m, c] of Object.entries(modes))
  console.log(n, m, 'lowest text contrast', Math.min(...['ink', 'body', 'dim', 'accent'].flatMap((k) => [ratio(c[k], c.bg), ratio(c[k], c.panel)])).toFixed(2));
const vars = Object.entries(LOOKS).flatMap(([n, modes]) => Object.entries(modes).map(([m, c]) => `.doc[data-look=${n}][data-mode=${m}]{color-scheme:${m};${Object.entries(c).map(([k, v]) => `--${k}:${v}`).join(';')}}`)).join('\n');
const CSS = `
@font-face{font-family:Literata;src:url(data:font/woff2;base64,${f64('literata')}) format('woff2');font-weight:200 900}
@font-face{font-family:Nunito;src:url(data:font/woff2;base64,${f64('nunito')}) format('woff2');font-weight:200 1000}
${vars}
*{box-sizing:border-box}
body{margin:0}
.bar{display:flex;flex-wrap:wrap;gap:8px;padding:8px 0 14px;font:600 14px/1.4 system-ui,sans-serif}
.bar button{font:inherit;color:inherit;background:none;border:1px solid color-mix(in srgb,currentColor 35%,transparent);border-radius:8px;padding:8px 14px;cursor:pointer}
.bar button[aria-pressed=true]{border-color:currentColor;box-shadow:inset 0 0 0 1px currentColor}
.bar .mode{margin-left:auto}
.doc{container-type:inline-size;background:var(--bg);color:var(--body);border-radius:10px;overflow:hidden}
.doc :is(h1,h2,p,ul,ol,table,figure,pre){margin:0}
.page{max-width:1240px;margin:0 auto;padding:clamp(28px,6cqi,72px) clamp(20px,5cqi,64px) 64px}
h1,h2,b,th{color:var(--ink)} h1,h2{text-wrap:balance}
.meta,.cap{color:var(--dim)}
.lead{color:var(--body);text-wrap:pretty}
.txt{max-width:68ch}.txt>*+*{margin-top:.9em!important}
ul,ol{padding-left:1.3em} li+li{margin-top:.4em} li::marker{color:var(--accent);font-weight:700}
table{width:100%;border-collapse:collapse;font-size:.94em} th,td{text-align:left;vertical-align:top;padding:.6em 1em .6em 0;border-bottom:1px solid var(--line)} th{font-weight:650}
.scroll{overflow-x:auto}
code,pre{font-family:ui-monospace,"Cascadia Mono",Consolas,Menlo,monospace;font-size:.86em}
pre{background:var(--panel);padding:1em 1.2em;overflow-x:auto;color:var(--ink);line-height:1.6}
svg{display:block;width:100%;height:auto;font-family:inherit}
svg .bx{fill:var(--panel);stroke:var(--line);stroke-width:1.5} svg .key{stroke:var(--accent);stroke-width:2}
svg text{fill:var(--ink);font-size:17px;font-weight:650;text-anchor:middle} svg .s{fill:var(--dim);font-size:13px;font-weight:450}
svg path{fill:none;stroke:var(--accent);stroke-width:2} svg .hd{fill:var(--accent);stroke:none}
.next b{color:var(--accent)} figure .cap{margin-top:.8em;font-size:.9em}

/* 1 linen: a quiet book */
[data-look=linen] .page{font:17.5px/1.68 Literata,Georgia,serif}
[data-look=linen] h1{font-size:clamp(30px,5cqi,46px);line-height:1.16;font-weight:500;letter-spacing:-.015em;max-width:22ch}
[data-look=linen] .meta{font-size:.86em;margin-bottom:14px}
[data-look=linen] .lead{font-size:1.16em;line-height:1.6;max-width:56ch;margin-top:20px}
[data-look=linen] .glance{margin-top:38px;padding:24px 0;border-block:1px solid var(--line)}
[data-look=linen] .glance h2{font-size:1.12em;margin-bottom:.7em}
[data-look=linen] .glance ul{list-style:none;padding:0;display:grid;gap:18px 36px}
[data-look=linen] .glance li{margin:0}[data-look=linen] .glance b{display:block}
[data-look=linen] section{margin-top:52px}
[data-look=linen] section h2{font-size:1.45em;line-height:1.25;font-weight:550;margin-bottom:.6em}
[data-look=linen] pre{border-radius:4px}
@container(min-width:700px){[data-look=linen] .glance ul{grid-template-columns:repeat(3,1fr)}}
@container(min-width:960px){[data-look=linen] section{display:grid;grid-template-columns:250px 1fr;column-gap:52px}[data-look=linen] section h2{margin:0}}

/* 2 plaster: round and soft, the short version stays beside the text */
[data-look=plaster] .page{font:17px/1.65 Nunito,system-ui,sans-serif;font-weight:450}
[data-look=plaster] h1{font-size:clamp(30px,4.6cqi,44px);line-height:1.15;font-weight:800;letter-spacing:-.015em;max-width:24ch}
[data-look=plaster] .meta{margin-top:12px;font-size:.92em}
[data-look=plaster] header{display:flex;flex-direction:column}[data-look=plaster] .meta{order:2}[data-look=plaster] .lead{order:3;font-size:1.14em;margin-top:16px;max-width:60ch}
[data-look=plaster] .glance{background:var(--panel);border-radius:22px;padding:24px 26px;margin-top:30px}
[data-look=plaster] h2{font-size:1.36em;font-weight:800;line-height:1.3;margin-bottom:.5em}
[data-look=plaster] .glance h2{font-size:1.1em;color:var(--accent)}
[data-look=plaster] .glance ul{list-style:none;padding:0}[data-look=plaster] .glance li+li{margin-top:.9em}
[data-look=plaster] section{margin-top:44px}[data-look=plaster] pre{border-radius:16px}[data-look=plaster] .bx{rx:20px}
@container(min-width:960px){[data-look=plaster] .page{display:grid;grid-template-columns:minmax(0,1fr) 310px;column-gap:60px}[data-look=plaster] header{grid-column:1/-1}[data-look=plaster] .glance{grid-column:2;grid-row:2;align-self:start;margin-top:44px}[data-look=plaster] .rest{grid-column:1;grid-row:2}}

/* 3 honey: the locked gate page, warmed */
[data-look=honey] .page{font:16px/1.6 ui-sans-serif,system-ui,"Segoe UI",Roboto,sans-serif}
[data-look=honey] .meta{font:500 12px/1.5 ui-monospace,"Cascadia Mono",Consolas,monospace}
[data-look=honey] h1{margin-top:30px;font-size:clamp(24px,3.6cqi,32px);line-height:1.22;font-weight:550;letter-spacing:-.02em;max-width:34ch}
[data-look=honey] .lead{margin-top:14px;font-size:1.06em;max-width:70ch}
[data-look=honey] h2{font-size:1em;font-weight:650;margin-bottom:.6em}
[data-look=honey] .glance,[data-look=honey] section{margin-top:40px}
[data-look=honey] .glance ul{list-style:none;padding:0}
[data-look=honey] .glance li{margin:0;padding:.55em 0;border-top:1px solid var(--line)}
[data-look=honey] pre{border:1px solid var(--line);border-radius:4px}[data-look=honey] .bx{rx:3px}
@container(min-width:700px){[data-look=honey] .glance,[data-look=honey] section{display:grid;grid-template-columns:170px 1fr;column-gap:32px}[data-look=honey] h2{margin:0}[data-look=honey] .glance li{display:grid;grid-template-columns:190px 1fr}[data-look=honey] .glance h2{padding-top:.55em}}
`;
const box = (x, y, t, s, k = '') => `<rect class="bx ${k}" x="${x}" y="${y}" width="190" height="70" rx="8"/><text x="${x + 95}" y="${y + 31}">${t}</text><text class="s" x="${x + 95}" y="${y + 52}">${s}</text>`;
const arrow = (x1, x2, y) => `<path d="M${x1} ${y}H${x2 - 9}"/><path class="hd" d="M${x2 - 10} ${y - 6}l10 6-10 6z"/>`;
const DOC = `<main class="page">
<header><p class="meta">Design note, 16 December 2026</p><h1>One style for every document</h1>
<p class="lead">Every HTML document should look like it came from the same place, and be easy to read on a tired evening.</p></header>
<div class="glance"><h2>In short</h2><ul>
<li><b>Today</b> <span>Two page builders, two different looks.</span></li>
<li><b>Change</b> <span>One style file, and a script that puts it on any page.</span></li>
<li><b>You decide</b> <span>Which of three looks becomes yours.</span></li></ul></div>
<div class="rest">
<section><h2>What you see today</h2><div class="txt"><p>The page for approving a plan is cool grey with amber. The page for diagrams is warm paper with blue links. Pages an agent writes by itself have <b>no style rules at all</b>.</p>
<div class="scroll"><table><tr><th>Document</th><th>Look today</th><th>After</th></tr><tr><td>Plan approval</td><td>Cool grey, amber</td><td>House style</td></tr><tr><td>Diagrams</td><td>Warm paper, blue</td><td>House style</td></tr><tr><td>Written by an agent</td><td>Different each time</td><td>House style</td></tr></table></div></div></section>
<section><h2>How it will work</h2><div><figure><svg viewBox="0 0 720 100" role="img" aria-label="An agent writes content, the script adds the style, you get a finished page">${box(2, 14, 'Content', 'the agent writes it')}${arrow(194, 262, 49)}${box(264, 14, 'Style script', 'adds the look', 'key')}${arrow(456, 524, 49)}${box(526, 14, 'Finished page', 'one file, works offline')}</svg></figure>
<div class="txt" style="margin-top:1.4em"><ol><li>The agent writes plain content, without colours or fonts.</li><li>The script adds your style and saves one file.</li><li>You open it in any browser, light or dark.</li></ol></div></div></section>
<section><h2>The command</h2><div class="txt"><p>An agent runs one line. The name <code>style.mjs</code> is only an example here.</p><pre>node style.mjs notes.html finished.html</pre></div></section>
<section class="next"><h2>What to do next</h2><div class="txt"><p><b>Pick one look.</b> You can also mix them, such as the letters of one with the colours of another.</p></div></section>
</div></main>`;
writeFileSync(new URL('looks.html', import.meta.url), `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Three looks</title><style>${CSS}</style></head><body>
<div class="bar"><button data-l="linen">1 Linen</button><button data-l="plaster">2 Plaster</button><button data-l="honey">3 Honey</button><button class="mode">Dark</button></div>
<div class="doc" data-look="${process.argv[2] ?? 'linen'}" data-mode="${process.argv[3] ?? 'light'}">${DOC}</div>
<script>const d=document.querySelector('.doc'),bs=[...document.querySelectorAll('[data-l]')],m=document.querySelector('.mode');
const show=()=>{bs.forEach(b=>b.setAttribute('aria-pressed',b.dataset.l===d.dataset.look));m.textContent=d.dataset.mode==='light'?'Show dark':'Show light'};
bs.forEach(b=>b.onclick=()=>{d.dataset.look=b.dataset.l;show()});m.onclick=()=>{d.dataset.mode=d.dataset.mode==='light'?'dark':'light';show()};show()</script></body></html>`);
