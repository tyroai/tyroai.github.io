// Paletin ekrandaki tonları. Açıkta kaynağın kendi renkleri; koyuda aynı renk, zeminden ayrılıp okunana kadar
// beyaza çekilir. Markanın kendi paletinde (`dark`) tonlar elle verilidir, ailenin koyu ışığıyla aynıdır.
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const hex = (c) => `#${c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
const lum = (c) => { const [r, g, b] = c.map((v) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const WHITE = [255, 255, 255], CARD = rgb('#16161c');

/** Zeminden `want` kat ayrılana kadar beyaza çeker */
const lift = (h, want, on = CARD) => { let c = rgb(h); for (let k = 0.04; contrast(c, on) < want && k <= 1; k += 0.04) c = mix(rgb(h), WHITE, k); return hex(c); };
/** Beyaz zeminde `want` kat okunana kadar karartır */
const sink = (h, want) => { let c = rgb(h); for (let k = 0.04; contrast(c, WHITE) < want && k <= 1; k += 0.04) c = mix(rgb(h), [0, 0, 0], k); return hex(c); };

export function tones(p, dark) {
  const accent = p.accent || p.ink, btn = p.btn || p.ink, glow = p.glow || hex(mix(rgb(p.chart), WHITE, 0.45));
  if (!dark) return { accent, ink: p.ink, btn, chart: p.chart, deep: p.deep, glow, word: sink(p.from, 2.9) };
  return { accent: lift(accent, 5), ink: lift(p.ink, 7), btn: lift(btn, 2.4), chart: lift(p.chart, 4.5), deep: lift(p.ink, 12), glow, word: lift(p.from, 6), ...p.dark };
}
export const rgbOf = (h) => rgb(h).join(' ');
