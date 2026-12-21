import { ACCENTS } from './accents.mjs';
import { PALETTES } from './palettes.mjs';
const lin = (c) => {
  c /= 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};
const L = (h) => {
  const n = parseInt(h.slice(1), 16);
  return 0.2126 * lin(n >> 16) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255);
};
const ratio = (a, b) => {
  const [x, y] = [L(a), L(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};
let bad = 0;
for (const [id, a] of Object.entries(ACCENTS))
  for (const m of ['light', 'dark']) {
    const p = PALETTES.paper[m],
      c = a[m],
      out = [];
    const need = (w, x, y, min) => {
      const r = ratio(x, y);
      out.push(`${w} ${r.toFixed(2)}${r < min ? ' FAIL' : ''}`);
      if (r < min) bad++;
    };
    need('on/fill', c.on, c.fill, 4.5);
    need('text/bg', c.text, p.bg, 4.5);
    need('text/surface', c.text, p.surface, 4.5);
    need('text/soft', p.text, c.soft, 4.5);
    need('line/bg', c.line ?? c.fill, p.bg, 3);
    console.log(id, m, out.join(', '));
  }
console.log(bad ? `${bad} below` : 'all pass');
