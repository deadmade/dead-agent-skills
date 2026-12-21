import { PALETTES } from './palettes.mjs';
const lin = (c) => {
  c /= 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};
const L = (h) => {
  const n = parseInt(h.slice(1), 16);
  return 0.2126 * lin(n >> 16) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255);
};
export const ratio = (a, b) => {
  const [x, y] = [L(a), L(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};
let bad = 0;
for (const [id, p] of Object.entries(PALETTES))
  for (const mode of ['light', 'dark']) {
    const c = p[mode];
    const rows = [];
    const need = (what, a, b, min) => {
      const r = ratio(a, b);
      rows.push(`${what} ${r.toFixed(2)}${r < min ? ' FAIL<' + min : ''}`);
      if (r < min) bad++;
    };
    for (const bg of ['bg', 'surface']) {
      for (const t of ['text', 'muted', 'accent', 'add', 'mod', 'del', 'move']) need(`${t}/${bg}`, c[t], c[bg], 4.5);
      need(`edge/${bg}`, c.edge, c[bg], 3);
    }
    c.dept.forEach(([f, s], i) => {
      need(`text/dept${i}`, c.text, f, 4.5);
      need(`stroke/dept${i}`, s, f, 3);
      need(`stroke${i}/bg`, s, c.bg, 3);
    });
    console.log(`${id} ${mode}: ` + rows.join(', '));
  }
console.log(bad ? `${bad} below` : 'all pass');
