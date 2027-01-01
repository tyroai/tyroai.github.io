// Kilimin kimliği: proje adından tohumlanan kompozisyon, renk düzeni ve kenar suyu. Hücre ızgarası döndürür; boyamayı weave.js yapar.
// Şekiller Anadolu dokumasının sözcükleri (göz, suyolu, koçboynuzu, muska, tarak…), kuruluş çağdaş: büyük, yalın, az renkli.
import { hash, rng } from "@tyro/ui"
import { PORTFOLIO } from "../state/index.js"

/** Boya kazanı: 0 ana renk · 1 koyusu · 2 açığı · 3 yün · 4 deve tüyü · 5 kara */
export const HUE = 0, DEEP = 1, PALE = 2, WOOL = 3, CAMEL = 4, COAL = 5
/** Düzen: [zemin, şekil, ikinci şekil, ince çizgi, benek] */
const SCHEME = [
  [WOOL, HUE, DEEP, COAL, CAMEL], [HUE, WOOL, DEEP, COAL, PALE], [DEEP, PALE, HUE, WOOL, CAMEL], [COAL, HUE, WOOL, PALE, CAMEL],
  [PALE, DEEP, HUE, WOOL, COAL], [HUE, DEEP, WOOL, PALE, COAL], [WOOL, DEEP, HUE, CAMEL, COAL], [DEEP, WOOL, HUE, PALE, CAMEL],
]
const mod = (a, n) => ((a % n) + n) % n
const bits = (rows) => rows.map((r) => [...r].map((c) => (c === "." ? 0 : c === "o" ? 2 : 1)))
// Yarım damgalar (soldaki sütun eksen, ayna karşısı çizerken)
const HORN = bits(["1......", "1.1111.", "1.1..1.", "1.1.11.", "1.1....", "1.11111", "1......", "111....", ".......", "..o....", ".ooo...", "..o...."])
const HANDS = bits(["o......", "oo.....", "o......", "11.....", "111111.", "1....1.", "1.11.1.", "1.1..1.", "1.1111.", "11.....", "111....", "1111...", "11111..", "111111.", "......."])
const KEY = bits(["11111111", "1......1", "1.1111.1", "1.1..1.1", "1.1.11.1", "1.1....1", "1.111111", "1......."])

/**
 * Kompozisyonlar. P: bir motifin boyu (aşamanın ortasına oturtmak için) · row(m: eksene uzaklık, y: satır, x: sütun, o: { half, n, r: sayılar }) → düzendeki rol 0..4
 */
const FORMS = {
  goz: { P: (o) => 2 * o.half + 4, row: (m, y, x, o) => { const P = 2 * o.half + 4, dy = Math.abs(mod(y, P) - P / 2), d = Math.floor(m + dy), k = o.r[0] % 2 ? 2 : 3, ring = Math.floor(d / k); if (d > o.half + 1) { const e = Math.floor((o.half - m) + (P / 2 - dy)); return e < 2 ? 4 : e < 4 ? 3 : 0 } return d < 2 ? 4 : [1, 3, 2, 0, 1, 1, 3, 2][ring % 8] } },
  suyolu: { P: (o) => 20, row: (m, y, x, o) => { const L = [0, 0, 1, 1, 3, 2, 2, 3, 1, 0], k = 2, fold = Math.abs(mod(m, 12) - 6), s = Math.floor((y + (o.half > 11 ? fold * 1.5 : m)) / k); return L[mod(s, L.length)] } },
  koc: { P: (o) => HORN.length * Math.max(1, Math.floor((o.half + 1) / 7)), row: (m, y, x, o) => { const s = Math.max(1, Math.floor((o.half + 1) / 7)), h = HORN.length * s, j = Math.floor(mod(y, h) / s), i = Math.floor(m / s), b = HORN[j]?.[i] ?? 0, odd = Math.floor(y / h) % 2; return b === 2 ? 4 : b ? (odd ? 2 : 1) : m > o.half - 1 ? 3 : 0 } },
  pitrak: { P: (o) => 2 * Math.min(o.half - 1, 13) + 5, row: (m, y, x, o) => { const R = Math.min(o.half - 1, 13), P = 2 * R + 5, dy = Math.abs(mod(y, P) - (P - 1) / 2), d = m + dy, tooth = mod(Math.floor(m - dy + 40), 4) < 2; if (d < 2) return 4; if (d <= R * 0.42) return 1; if (d <= R * 0.42 + 1) return 3; if (d <= R - 3) return 2; if (d <= R) return tooth ? 2 : 0; return d >= R + 5 && d <= R + 6 ? 1 : 0 } },
  muska: { P: (o) => (o.half > 14 ? 16 : 12), row: (m, y, x, o) => { const T = o.half > 14 ? 8 : 6, tx = Math.floor(m / T), ty = Math.floor(y / T), u = mod(m, T), v = mod(y, T), up = (tx + ty) % 2, inside = up ? u + v < T : u >= v; const c = [1, 2, 4, 1, 3, 2][mod(tx * 2 + ty * o.r[1], 6)]; return inside ? c : 0 } },
  sandik: { P: (o) => Math.round(Math.floor(o.n / (o.n > 30 ? 2 : 1)) * 0.82), row: (m, y, x, o) => { const cols = o.n > 30 ? 2 : 1, bw = Math.floor(o.n / cols), c = Math.min(cols - 1, Math.floor(x / bw)), u = x - c * bw, bh = Math.round(bw * 0.82), yy = y + c * Math.floor(bh / 2), v = mod(yy, bh), ring = Math.min(u, bw - 1 - u, v, bh - 1 - v), t = (Math.floor(yy / bh) + c) % 3; const seq = [[0, 1, 1, 3, 2, 2, 4], [0, 2, 2, 0, 1, 1, 3], [0, 3, 1, 1, 1, 4, 4]][t]; return seq[Math.min(6, Math.floor(ring / (bw > 17 ? 1.5 : 1)))] } },
  yildiz: { P: (o) => 2 * Math.min(o.half - 1, 12) + 7, row: (m, y, x, o) => { const a = Math.min(o.half - 1, 12), P = 2 * a + 7, dy = Math.abs(mod(y, P) - (P - 1) / 2), box = Math.max(m, dy), dia = m + dy, star = box <= a * 0.72 || dia <= a * 1.02; if (dia <= 2) return 4; if (dia <= a * 0.5) return 0; if (box <= a * 0.36 || dia <= a * 0.56) return 3; if (star) return Math.floor(y / P) % 2 ? 2 : 1; return dy > a + 1.4 ? (mod(x, 4) < 2 ? 3 : 0) : 0 } },
  tarak: { P: (o) => 14, row: (m, y, x, o) => { const h = 7, w = o.half > 10 ? 3 : 2, t = Math.floor((m + 1) / w) % 2, k = Math.floor((y + (t ? 5 : 0)) / h); return [0, 1, 0, 2, 0, 4, 0, 1][mod(k, 8)] } },
  agac: { P: (o) => (o.half > 9 ? 11 : 8), row: (m, y, x, o) => { const P = o.half > 9 ? 11 : 8, lw = o.half > 9 ? 3 : 2, tip = o.half - lw - 1, a = mod(y + m, P), leaf = m >= tip && m < tip + lw && mod(y + tip, P) < lw + 1; if (m < 1) return 3; if (leaf) return Math.floor((y + tip) / P) % 2 ? 4 : 2; if (m < tip && a < 2) return 1; return o.half > 9 && m > 2 && m < tip - 2 && mod(y + m - 5, P) < 1 ? 2 : 0 } },
  cengel: { P: (o) => 2 * Math.max(5, o.half - 5) + 12, row: (m, y, x, o) => { const R = Math.max(5, o.half - 5), P = 2 * R + 12, dy = Math.abs(mod(y, P) - P / 2), d = m + dy, s = mod(Math.floor(m - dy + 60), 6); if (d <= 1) return 3; if (d <= R - 4) return d > R - 6 ? 2 : (m < 1 || dy < 1) && d < R - 6 ? 4 : 0; if (d >= R - 1 && d <= R + 1) return 1; if (d > R + 1 && d <= R + 4 && s < 2) return 1; if (d > R + 3 && d <= R + 5 && s < 4) return 1; return 0 } },
  elibelinde: { P: (o) => HANDS.length * Math.max(1, Math.floor((o.half + 1) / 7)), row: (m, y, x, o) => { const s = Math.max(1, Math.floor((o.half + 1) / 7)), h = HANDS.length * s, q = Math.floor(y / h), j0 = Math.floor(mod(y, h) / s), j = q % 2 ? HANDS.length - 1 - j0 : j0, b = HANDS[j]?.[Math.floor(m / s)] ?? 0; return b === 2 ? 4 : b ? (q % 3 === 1 ? 2 : 1) : m > o.half - 1 ? (mod(y, 4) < 2 ? 3 : 0) : 0 } },
  kafes: { P: (o) => (o.half > 14 ? 12 : 9), row: (m, y, x, o) => { const P = o.half > 14 ? 12 : 9, a = m + y, b = y - m + 1200, u = mod(a, P), v = mod(b, P); if (u < 2 || v < 2) return 1; const c = Math.floor(a / P) + Math.floor(b / P); if (u > P / 2 - 1 && u < P / 2 + 2 && v > P / 2 - 1 && v < P / 2 + 2) return 3; return mod(c, 3) === 0 ? 2 : mod(c, 3) === 1 ? 0 : 4 } },
  cicim: { P: (o) => 42, row: (m, y, x, o) => { const S = [[6, "zig"], [2, "duz"], [7, "goz"], [2, "duz"], [4, "dama"], [3, "bos"], [8, "uc"], [2, "duz"], [5, "cizgi"], [3, "bos"]]; let v = mod(y, 42), k = 0; while (v >= S[k][0]) { v -= S[k][0]; k++ } const [h, f] = S[k]; if (f === "zig") return Math.abs(v - Math.abs(mod(m, 6) - 3) - 1) < 1.5 ? 1 : 0; if (f === "duz") return k % 4 === 1 ? 3 : 2; if (f === "goz") { const d = Math.abs(mod(m, 8) - 4) + Math.abs(v - 3); return d < 1 ? 4 : d < 3 ? 2 : d < 4 ? 3 : 0 } if (f === "dama") return (Math.floor(m / 2) + Math.floor(v / 2)) % 2 ? 1 : 0; if (f === "uc") return mod(m, 8) <= h - v && 8 - mod(m, 8) <= h - v + 1 ? 1 : mod(m, 8) < 1 ? 4 : 0; if (f === "cizgi") return mod(m, 4) < 2 ? 4 : 0; return 0 } },
  basamak: { P: (o) => Math.floor(o.n / 2.6), row: (m, y, x, o) => { const c = Math.max(4, Math.round(o.n / 5)), i = Math.floor(x / c), step = Math.floor(o.n / 2.6), v = y + i * Math.floor(step / 2) + (i % 2) * 3, k = Math.floor(v / step); const r = [1, 0, 2, 4, 0, 1, 3, 0, 2][mod(k * o.r[2] + i * 4, 9)]; return mod(v, step) < 1 ? 3 : r } },
  kumsaati: { P: (o) => 2 * Math.max(7, Math.round(o.half * 0.9)), row: (m, y, x, o) => { const H = Math.max(7, Math.round(o.half * 0.9)), dy = Math.abs(mod(y, 2 * H) - H), k = dy * (o.half / H); if (m <= k - 5) return m <= k - 9 ? 4 : 3; if (m <= k) return Math.floor((y + H) / (2 * H)) % 2 ? 2 : 1; return m >= o.half - 1 - (H - dy) * 0.28 && m > k + 3 ? 2 : 0 } },
  anahtar: { P: (o) => (o.half >= 15 ? 16 : 8), row: (m, y, x, o) => { const s = o.half >= 15 ? 2 : 1, w = 8 * s, i = Math.floor(mod(m, w) / s), j = Math.floor(mod(y + Math.floor(m / w) * 4 * s, w) / s), b = KEY[j][i]; return b ? (Math.floor(y / (w * 3)) % 2 ? 2 : 1) : mod(Math.floor(m / w), 2) ? 4 : 0 } },
}
export const FORM_NAMES = { goz: "Göz", suyolu: "Suyolu", koc: "Koçboynuzu", pitrak: "Pıtrak", muska: "Muska", sandik: "Sandıklı", yildiz: "Yıldız", tarak: "Tarak", agac: "Hayat ağacı", cengel: "Çengel", elibelinde: "Elibelinde", kafes: "Kafes", cicim: "Cicim", basamak: "Basamak", kumsaati: "Kum saati", anahtar: "Anahtar" }

// Aynı portföyde iki proje aynı kompozisyonu almaz: adların tohum sırası kompozisyon sırasıdır
const keys = Object.keys(FORMS)
const DNA = new Map([...PORTFOLIO].sort((a, b) => hash(a.name) - hash(b.name)).map((p, i) => {
  const r = rng(`kilim:${p.name}`), main = r.int(0, SCHEME.length - 1)
  let alt = r.int(0, SCHEME.length - 1)
  if (SCHEME[alt][0] === SCHEME[main][0]) alt = (alt + 1) % SCHEME.length
  return [p.id, { form: keys[i % keys.length], main, alt, edge: r.int(0, 3), r: [r.int(0, 9), r.int(1, 3), r.pick([2, 4, 5])] }]
}))
export const dna = (pr) => DNA.get(pr)

/** Kenar suyu: 0 düz iki renk · 1 diş · 2 eğri çizgi · 3 benek. → renk ya da -1 */
function edging(kind, i, y, w, S) {
  if (i === 0) return S[3]
  if (kind === 0) return i < w - 1 ? S[1] : S[0]
  if (kind === 1) return mod(y, 4) < 2 ? S[1] : S[0]
  if (kind === 2) return mod(y + i, 5) < 2 ? S[2] : S[0]
  return i === Math.floor(w / 2) && mod(y, 4) < 2 ? S[4] : S[1]
}
/**
 * Kilimin hücreleri. n: en (tek sayı), rows: dokunan boy, full: bitince olacağı boy, marks: [{ y, slips, k }] taşların satırı (aşamalar arasındaki ince su; her kayma bir çizgi daha ekler)
 * → Uint8Array (n × rows), değerler boya kazanı sırası
 */
export function grid(pr, n, rows, marks = [], full = rows) {
  const D = DNA.get(pr), F = FORMS[D.form], out = new Uint8Array(n * rows), w = n >= 33 ? 4 : n >= 21 ? 3 : n >= 13 ? 2 : 0
  const inner = n - 2 * w, half = (inner - 1) / 2, o = { n: inner, half, r: D.r }
  const cuts = [...marks].sort((a, b) => a.y - b.y), P = F.P(o)
  for (let y = 0; y < rows; y++) {
    const k = cuts.findIndex((c) => y < c.y), phase = k < 0 ? cuts.length : k, S = SCHEME[phase % 2 ? D.alt : D.main]
    // Motif aşamanın tam ortasına oturur; aşama kısaysa ortası görünür
    const mid = Math.round(((cuts[phase - 1]?.y ?? 0) + (cuts[phase]?.y ?? full)) / 2), v = y - mid + Math.floor(P / 2) + P * (60 + phase)
    for (let x = 0; x < n; x++) {
      const e = Math.min(x, n - 1 - x)
      out[y * n + x] = e < w ? edging(D.edge, e, y, w, S) : S[F.row(Math.abs(x - w - half), v, x - w, o)]
    }
  }
  for (const c of cuts) {
    const h = 3 + 2 * (c.slips ?? 0), y0 = Math.round(c.y - h / 2)
    for (let q = 0; q < h; q++) {
      const y = y0 + q
      if (y < 0 || y >= rows) continue
      const col = q === 0 || q === h - 1 ? COAL : q % 2 ? WOOL : null
      for (let x = 0; x < n; x++) out[y * n + x] = col ?? (Math.floor(x / 2) % 2 ? COAL : HUE)
    }
  }
  return out
}
