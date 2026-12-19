// Throwaway: builds looks-2.html, one sample document in five looks, light and dark. Also prints text contrast.
import { readFileSync, writeFileSync } from 'node:fs';
const f64 = (n) => readFileSync(new URL(`fonts/${n}-normal.woff2`, import.meta.url)).toString('base64');
const LOOKS = {
  honey: {
    light: { bg: '#f3f0ea', panel: '#fcfaf6', ink: '#1f1c18', body: '#3c3730', dim: '#635c51', line: '#cbc3b5', accent: '#875000' },
    dark: { bg: '#151310', panel: '#1f1c17', ink: '#f0ebe2', body: '#d0c9bd', dim: '#a69d8e', line: '#4a4338', accent: '#eaa945' },
  },
  walnut: {
    light: { bg: '#f5f1e9', panel: '#fdfbf6', ink: '#2b211a', body: '#453a31', dim: '#6b5d51', line: '#d3c7b6', accent: '#7d4a12' },
    dark: { bg: '#17120f', panel: '#231b16', ink: '#f2e9df', body: '#d5c9bc', dim: '#ab9c8c', line: '#4b3d32', accent: '#e8b06a' },
  },
  inkwell: {
    light: { bg: '#f4f1ea', panel: '#fdfcf8', ink: '#1d2530', body: '#3a414a', dim: '#5d646c', line: '#cfcabd', accent: '#24507a' },
    dark: { bg: '#14171b', panel: '#1e2329', ink: '#ece9e1', body: '#cdccc6', dim: '#9fa3a6', line: '#3e454d', accent: '#93bfe6' },
  },
  hearth: {
    light: { bg: '#faf6ee', panel: '#f6e6c4', ink: '#2a2012', body: '#463b2b', dim: '#66573f', line: '#ddcfb2', accent: '#8a4510' },
    dark: { bg: '#181410', panel: '#33270f', ink: '#f6ecd9', body: '#d9cdb8', dim: '#b3a48a', line: '#51442c', accent: '#f2b35c' },
  },
  desk: {
    light: { bg: '#cfd3c2', panel: '#fdfcf7', ink: '#20261c', body: '#3b4136', dim: '#4f5648', line: '#d6d8ca', accent: '#3c5a2c' },
    dark: { bg: '#10130e', panel: '#1f241c', ink: '#eef0e6', body: '#d0d4c6', dim: '#a1a893', line: '#414a3a', accent: '#b0cf93' },
  },
};
const lum = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((s, c, i) => s + c * [0.2126, 0.7152, 0.0722][i], 0);
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
for (const [n, modes] of Object.entries(LOOKS)) for (const [m, c] of Object.entries(modes))
  console.log(n, m, 'lowest text contrast', Math.min(...['ink', 'body', 'dim', 'accent'].flatMap((k) => [ratio(c[k], c.bg), ratio(c[k], c.panel)])).toFixed(2));
const vars = Object.entries(LOOKS).flatMap(([n, modes]) => Object.entries(modes).map(([m, c]) => `.doc[data-look=${n}][data-mode=${m}]{color-scheme:${m};${Object.entries(c).map(([k, v]) => `--${k}:${v}`).join(';')}}`)).join('\n');
const CSS = `
@font-face{font-family:Literata;src:url(data:font/woff2;base64,${f64('literata')}) format('woff2');font-weight:200 900}
@font-face{font-family:Atkinson;src:url(data:font/woff2;base64,${f64('atkinson-hyperlegible-next')}) format('woff2');font-weight:200 800}
@font-face{font-family:Figtree;src:url(data:font/woff2;base64,${f64('figtree')}) format('woff2');font-weight:300 900}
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

/* 3 honey: the locked gate page, warmed */
.doc .page{font:16px/1.6 ui-sans-serif,system-ui,"Segoe UI",Roboto,sans-serif}
.doc .meta{font:500 12px/1.5 ui-monospace,"Cascadia Mono",Consolas,monospace}
.doc h1{margin-top:30px;font-size:clamp(24px,3.6cqi,32px);line-height:1.22;font-weight:550;letter-spacing:-.02em;max-width:34ch}
.doc .lead{margin-top:14px;font-size:1.06em;max-width:70ch}
.doc h2{font-size:1em;font-weight:650;margin-bottom:.6em}
.doc .glance,.doc section{margin-top:40px}
.doc .glance ul{list-style:none;padding:0}
.doc .glance li{margin:0;padding:.55em 0;border-top:1px solid var(--line)}
.doc pre{border:1px solid var(--line);border-radius:4px}.doc .bx{rx:3px}
@container(min-width:700px){.doc .glance,.doc section{display:grid;grid-template-columns:170px 1fr;column-gap:32px}.doc h2{margin:0}.doc .glance li{display:grid;grid-template-columns:190px 1fr}.doc .glance h2{padding-top:.55em}}

/* walnut: a dark wooden title band */
[data-look=walnut]{--band:#3a2a1f}[data-look=walnut][data-mode=dark]{--band:#2d2018}
[data-look=walnut] .page{padding-top:0}
[data-look=walnut] header{background:var(--band);box-shadow:0 0 0 1200px var(--band);clip-path:inset(0 -1200px);padding:clamp(26px,4cqi,46px) 0 clamp(26px,4cqi,42px)}
[data-look=walnut] header h1{color:#fbf3e6;margin-top:10px;font-size:clamp(26px,4cqi,38px)}[data-look=walnut] header .lead{color:#e6d8c6}[data-look=walnut] header .meta{color:#d3b48c}
/* inkwell: serif headings over plain text, ink blue */
[data-look=inkwell] :is(h1,h2){font-family:Literata,Georgia,serif}
[data-look=inkwell] h1{font-size:clamp(30px,4.8cqi,44px);line-height:1.16;font-weight:500;margin-top:12px}
[data-look=inkwell] .meta{font:inherit;font-size:.9em}
[data-look=inkwell] h2{font-size:1.3em;font-weight:550;line-height:1.25}
[data-look=inkwell] .glance{border-top:2px solid var(--accent);padding-top:14px}[data-look=inkwell] .glance li:first-child{border-top:0}
@container(min-width:700px){[data-look=inkwell] .glance,[data-look=inkwell] section{grid-template-columns:210px 1fr}[data-look=inkwell] .glance h2{padding-top:.25em}}
/* hearth: one glowing box for the short version, letters made for easy reading */
[data-look=hearth] .page{font:17.5px/1.62 Atkinson,system-ui,sans-serif}
[data-look=hearth] .meta{font:inherit;font-size:.9em}
[data-look=hearth] h1{margin-top:10px;font-size:clamp(30px,4.8cqi,44px);line-height:1.14;font-weight:700}
[data-look=hearth] h2{font-size:1.22em;font-weight:700;line-height:1.35}
[data-look=hearth] .glance{display:block;background:var(--panel);border-radius:14px;padding:24px 28px 26px}
[data-look=hearth] .glance h2{padding:0;margin-bottom:.6em;color:var(--accent)}
[data-look=hearth] .glance ul{display:grid;gap:14px 34px}[data-look=hearth] .glance li{display:block;border:0;padding:0}[data-look=hearth] .glance b{display:block}
[data-look=hearth] pre{border:0;border-radius:10px}[data-look=hearth] .bx{rx:12px}
@container(min-width:700px){[data-look=hearth] .glance ul{grid-template-columns:repeat(3,1fr)}[data-look=hearth] section{grid-template-columns:200px 1fr}}
/* desk: one sheet of paper on a sage desk */
[data-look=desk]{padding:clamp(10px,3cqi,36px)}
[data-look=desk] .page{font:16.5px/1.62 Figtree,system-ui,sans-serif;background:var(--panel);border-radius:8px;box-shadow:0 1px 2px rgb(0 0 0/.12),0 12px 32px rgb(0 0 0/.1)}
[data-look=desk] .meta{font:inherit;font-size:.9em}
[data-look=desk] h1{margin-top:10px;font-size:clamp(28px,4.4cqi,40px);font-weight:650}
[data-look=desk] h2{font-size:1.08em}
[data-look=desk] :is(pre,.bx){background:color-mix(in srgb,var(--bg) 28%,var(--panel));fill:color-mix(in srgb,var(--bg) 28%,var(--panel));border:0}[data-look=desk] .bx{rx:8px}
`;
const box = (x, y, t, s, k = '') => `<rect class="bx ${k}" x="${x}" y="${y}" width="190" height="70" rx="8"/><text x="${x + 95}" y="${y + 31}">${t}</text><text class="s" x="${x + 95}" y="${y + 52}">${s}</text>`;
const arrow = (x1, x2, y) => `<path d="M${x1} ${y}H${x2 - 9}"/><path class="hd" d="M${x2 - 10} ${y - 6}l10 6-10 6z"/>`;
const DOC = `<main class="page">
<header><p class="meta">Design note, 16 December 2026</p><h1>One style for every document</h1>
<p class="lead">Every HTML document should look like it came from the same place, and be easy to read on a tired evening.</p></header>
<div class="glance"><h2>In short</h2><ul>
<li><b>Today</b> <span>Two page builders, two different looks.</span></li>
<li><b>Change</b> <span>One style file, and a script that puts it on any page.</span></li>
<li><b>You decide</b> <span>Which of five looks becomes yours.</span></li></ul></div>
<div class="rest">
<section><h2>What you see today</h2><div class="txt"><p>The page for approving a plan is cool grey with amber. The page for diagrams is warm paper with blue links. Pages an agent writes by itself have <b>no style rules at all</b>.</p>
<div class="scroll"><table><tr><th>Document</th><th>Look today</th><th>After</th></tr><tr><td>Plan approval</td><td>Cool grey, amber</td><td>House style</td></tr><tr><td>Diagrams</td><td>Warm paper, blue</td><td>House style</td></tr><tr><td>Written by an agent</td><td>Different each time</td><td>House style</td></tr></table></div></div></section>
<section><h2>How it will work</h2><div><figure><svg viewBox="0 0 720 100" role="img" aria-label="An agent writes content, the script adds the style, you get a finished page">${box(2, 14, 'Content', 'the agent writes it')}${arrow(194, 262, 49)}${box(264, 14, 'Style script', 'adds the look', 'key')}${arrow(456, 524, 49)}${box(526, 14, 'Finished page', 'one file, works offline')}</svg></figure>
<div class="txt" style="margin-top:1.4em"><ol><li>The agent writes plain content, without colours or fonts.</li><li>The script adds your style and saves one file.</li><li>You open it in any browser, light or dark.</li></ol></div></div></section>
<section><h2>The command</h2><div class="txt"><p>An agent runs one line. The name <code>style.mjs</code> is only an example here.</p><pre>node style.mjs notes.html finished.html</pre></div></section>
<section class="next"><h2>What to do next</h2><div class="txt"><p><b>Pick one look.</b> You can also mix them, such as the letters of one with the colours of another.</p></div></section>
</div></main>`;
writeFileSync(new URL('looks-2.html', import.meta.url), `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Five looks</title><style>${CSS}</style></head><body>
<div class="bar"><button data-l="honey">1 Honey</button><button data-l="walnut">2 Walnut</button><button data-l="inkwell">3 Inkwell</button><button data-l="hearth">4 Hearth</button><button data-l="desk">5 Desk</button><button class="mode">Dark</button></div>
<div class="doc" data-look="${process.argv[2] ?? 'walnut'}" data-mode="${process.argv[3] ?? 'light'}">${DOC}</div>
<script>const d=document.querySelector('.doc'),bs=[...document.querySelectorAll('[data-l]')],m=document.querySelector('.mode');
const show=()=>{bs.forEach(b=>b.setAttribute('aria-pressed',b.dataset.l===d.dataset.look));m.textContent=d.dataset.mode==='light'?'Show dark':'Show light'};
bs.forEach(b=>b.onclick=()=>{d.dataset.look=b.dataset.l;show()});m.onclick=()=>{d.dataset.mode=d.dataset.mode==='light'?'dark':'light';show()};show()</script></body></html>`);
