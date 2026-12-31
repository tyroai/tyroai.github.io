// STOK KUTULARI ÇİZİMİ: giriş ekranındaki depo sahasının ölçüleri, renkleri ve yerleşimi. Süs amaçlıdır, gerçek veri göstermez.
export const W = 46, H = 23, BOX = 25;                // karo yarı genişliği / yüksekliği, bir kutunun boyu
export const A = W - 4, B = H - 2;                    // kutunun yarı genişliği / derinliği
export const NEW = 2, DROP = 190;                     // tıklayınca eklenen kutu sayısı, düştükleri yükseklik
const TT = 28, EE = 16, TINT = [0.93, 1, 1.07];       // renk tablosu: yer × parlaklık × kutudan kutuya küçük fark
const AURORA = [[45, 212, 160], [59, 130, 246], [139, 92, 246]], NIGHT = [24, 34, 92];
export const clamp = (v) => Math.min(1, Math.max(0, v));
const noise = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
const mod = (a, n) => ((a % n) + n) % n;

const css = (c, f) => `rgb(${c.map((v) => Math.round(Math.min(255, v * f))).join(',')})`;
const COLORS = Array.from({ length: TT + 1 }, (_, t) => Array.from({ length: EE + 1 }, (__, n) => {
  const x = Math.min(1.9999, (t / TT) * 2), i = Math.floor(x), e = n / EE, k = 0.74 + 0.26 * e, glow = 0.18 * e * e;
  const c = AURORA[i].map((v, j) => { const hue = v + (AURORA[i + 1][j] - v) * (x - i), lit = NIGHT[j] + (hue - NIGHT[j]) * k; return lit + (255 - lit) * glow; });
  const pale = c.map((v) => v + (255 - v) * (0.42 + 0.2 * e));
  return TINT.map((f) => ({ top: css(c, 1.06 * f), left: css(c, 0.7 * f), right: css(c, 0.46 * f), tape: css(pale, 1), side: css(pale, 0.72), label: css(pale, 0.62) }));
}));
export const colorsAt = (place, warm) => COLORS[Math.round(clamp(place) * TT)][Math.round(clamp(warm) * EE)];

/** Bakılan noktanın (cx, cy) çevresindeki istifler, arkadan öne sıralı. Saha sınırsızdır: aynı yer hep aynı istifi verir. */
export function layout(cx, cy, w, h, pad) {
  const list = [], ca = Math.round((cx / W + cy / H) / 2), cb = Math.round((cy / H - cx / W) / 2), n = Math.ceil(((w / 2 + pad) / W + (h / 2 + pad) / H) / 2) + 4;
  for (let a = ca - n; a <= ca + n; a += 1) for (let b = cb - n; b <= cb + n; b += 1) {
    if (mod(a, 5) > 2 || mod(b, 4) === 3) continue;   // koridorlar
    const x = (a - b) * W, y = (a + b) * H, r = noise(a + 41, b + 41), s = 0.5 + 0.5 * Math.sin(a * 0.52 + 0.9) * Math.cos(b * 0.47 + 0.3);
    if (r < 0.14 || Math.abs(x - cx) > w / 2 + W + pad || y < cy - h / 2 - H - pad || y > cy + h / 2 + 170 + pad) continue;
    list.push({ key: `${a},${b}`, x, y, r, count: 1 + Math.round(s * s * 2.4 + r * 0.9), tints: Array.from({ length: 8 }, (_, i) => Math.floor(noise(a * 3 + i, b * 5 + i) * 3)), h: 0 });
  }
  return list.sort((p, q) => p.y - q.y || p.x - q.x);
}

const quad = (g, c, p) => { g.fillStyle = c; g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(p[2], p[3]); g.lineTo(p[4], p[5]); g.lineTo(p[6], p[7]); g.fill(); };

/** Tek kutu: üç yüz, üstten yana inen koli bandı ve sağ yüzde etiket. z: tabanın yerden yüksekliği. */
export function crate(g, c, z) {
  const lo = -z, hi = -z - BOX, m = 0.17;
  quad(g, c.left, [-A, hi, 0, hi + B, 0, lo + B, -A, lo]);
  quad(g, c.right, [A, hi, 0, hi + B, 0, lo + B, A, lo]);
  quad(g, c.top, [0, hi - B, A, hi, 0, hi + B, -A, hi]);
  // bant: üst yüzü boydan boya geçer, sol yüzde biraz iner
  const x0 = -A * (0.5 + m / 2), x1 = -A * (0.5 - m / 2), y0 = B * (0.5 - m / 2), y1 = B * (0.5 + m / 2);
  quad(g, c.tape, [x0, hi + y0, x1, hi + y1, x1 + A, hi + y1 - B, x0 + A, hi + y0 - B]);
  quad(g, c.side, [x0, hi + y0, x1, hi + y1, x1, hi + y1 + 7, x0, hi + y0 + 7]);
  quad(g, c.label, [A * 0.5, lo + B * 0.5 - 14, A * 0.82, lo + B * 0.18 - 14, A * 0.82, lo + B * 0.18 - 6, A * 0.5, lo + B * 0.5 - 6]);
}

/** Yerdeki gölge: istif yükseldikçe açılır */
export const shadow = (g, lift) => quad(g, `rgba(6,9,32,${0.36 - Math.min(0.16, lift * 0.006)})`, [5, -B - 1, A + 8, 3, 5, B + 6, -A - 1, 3]);

/** Seçilen istifin çerçevesi */
export function outline(g, lo, hi, alpha) {
  g.save(); g.globalAlpha *= alpha; g.strokeStyle = '#fff'; g.lineWidth = 1.8; g.lineJoin = 'round';
  g.beginPath(); g.moveTo(0, -hi - B); g.lineTo(A, -hi); g.lineTo(A, -lo); g.lineTo(0, -lo + B); g.lineTo(-A, -lo); g.lineTo(-A, -hi); g.closePath(); g.stroke(); g.restore();
}

/** Yere düşüp hafifçe seken hareket (0 → 1) */
export function bounce(p) {
  if (p < 0.62) return (p / 0.62) ** 2;
  if (p < 0.86) return 1 - 0.1 * (1 - ((p - 0.74) / 0.12) ** 2);
  return 1 - 0.025 * (1 - ((p - 0.93) / 0.07) ** 2);
}
