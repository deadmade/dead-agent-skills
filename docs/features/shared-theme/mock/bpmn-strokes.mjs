const lum = (h) => {
  const c = [1, 3, 5]
    .map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const r = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return Math.floor(((x + 0.05) / (y + 0.05)) * 100) / 100;
};
const bg = '#faf9f6';
const C = {
  blue: ['#e3ebf5', '#4a6a96'],
  orange: ['#f5e9d8', '#7d5a26'],
  green: ['#e2eedf', '#44703f'],
  purple: ['#ece4f1', '#6f5a85'],
  red: ['#f6e2df', '#9a4038'],
};
for (const [n, [f, s]] of Object.entries(C))
  console.log(n, 'stroke/fill', r(s, f), 'stroke/bg', r(s, bg), 'text/fill', r('#262421', f));
console.log('muted #9a958d on bg', r('#9a958d', bg));
