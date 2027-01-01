// Kabartma kâğıt: defterin zemini. Hedefi aşan hücre ışıkla kabarır, altında kalan çöker; hedefi tutan düz kâğıttır. Her eş çizgi %3 fark.
import { useEffect, useRef } from "react"
import { clamp, isCalm, useReveal, useSize, useTheme } from "@tyro/ui"
import { paletteOf, smooth } from "../ufuk/paint.js"
import { blend } from "./Products.ball.js"

const FULL = 0.14, STEP = 0.03, RIM = 18
const rgb = (c) => blend(c, c, 0).match(/\d+/g).map(Number)
/** Fark → yükseklik (−1…1): küçük farklar da elle hissedilsin */
const rise = (g) => Math.sign(g) * Math.min(1, Math.abs(g) / FULL) ** 0.8
/** Hücrenin üstü düz, kenarı yamaç */
const ramp = (t) => smooth((t - 0.5) / 0.66 + 0.5), line = (v) => Math.sign(v) * Math.abs(v) ** 1.25 * (FULL / STEP)

/** gaps[satır][sütun] (oran) · dry[sütun] 0 ışık … 1 mürekkep · grow[sütun] 0…1 */
function paint(g, { w: W, h: H, k: K, cols, lines, gaps, dry, grow, c, dark, bare }) {
  const EDGE = RIM * K, img = g.createImageData(W, H), px = img.data, z = new Float32Array(W * H), cw = (W - 2 * EDGE) / cols, ch = (H - 2 * EDGE) / lines
  const at = (q, i) => (q < 0 || i < 0 || q >= lines || i >= cols ? 0 : rise(gaps[q][i]) * grow[i])
  // Yükseklik: hücre ortaları arasında yuvarlak yamaç. Önce sütunlarda, sonra satırlarda yürür
  const top = Array.from({ length: lines + 2 }, (_, q) => Float32Array.from({ length: W }, (_, x) => { const u = (x - EDGE) / cw - 0.5, i = Math.floor(u), t = ramp(u - i), a = at(q - 1, i); return a + (at(q - 1, i + 1) - a) * t }))
  for (let y = 0, n = 0; y < H; y++) { const v = clamp((y - EDGE) / ch - 0.5, -1, lines - 0.001), q = Math.floor(v), t = ramp(v - q), a = top[q + 1], b = top[q + 2]; for (let x = 0; x < W; x++, n++) z[n] = a[x] + (b[x] - a[x]) * t }
  // Köşeler aşınmış toprak gibi yuvarlanır
  const tmp = new Float32Array(W * H), B = Math.round((bare ? 3 : 5) * K), wear = (from, to, n, step, rows, jump) => { for (let r = 0; r < rows; r++) { const o = r * jump; let s = 0; for (let i = -B; i < n; i++) { s += i + B < n ? from[o + (i + B) * step] : 0; if (i - B - 1 >= 0) s -= from[o + (i - B - 1) * step]; if (i >= 0) to[o + i * step] = s / (2 * B + 1) } } }
  for (let r = 0; r < 2; r++) { wear(z, tmp, W, 1, H, W); wear(tmp, z, H, W, W, 1) }
  // Haritacılar gibi: çizgi, rakamın geçtiği yerde kesilir
  const quietX = Float32Array.from({ length: W }, (_, x) => (((((x - EDGE) / cw) % 1) - 0.5) * cw) / (25 * K)), quietY = Float32Array.from({ length: H }, (_, y) => (((((y - EDGE) / ch) % 1) - 0.5) * ch) / (11 * K))
  const ink = rgb(c.ink), core = rgb(c.light), glow = rgb(c.hi), lit = dark ? core : glow, black = [0, 0, 0], shine = dark ? [255, 232, 196] : [255, 255, 255], SHARP = 17 * K
  for (let y = 0, n = 0; y < H; y++) for (let x = 0; x < W; x++, n++) {
    const v = z[n], r = x < W - 1 ? z[n + 1] : v, d = y < H - 1 ? z[n + W] : v, gx = (r - (x ? z[n - 1] : v)) * SHARP, gy = (d - (y ? z[n - W] : v)) * SHARP
    if (!v && !gx && !gy) continue
    // Kabaran ışık, çöken gölge; ışık sol üstten geldiği için yamaçlar parlar ya da kararır
    const up = v > 0, wet = 1 - 0.8 * dry[clamp(Math.floor((x - EDGE) / cw), 0, cols - 1)], sh = -(gx * 0.62 + gy) / Math.sqrt(1 + gx * gx + gy * gy), a = up ? v * (dark ? 0.7 : 0.82) * wet : -v * (dark ? 0.62 : 0.15), b = sh > 0 ? sh * (dark ? 0.16 : 0.9) : -sh * (dark ? 0.5 : 0.17)
    // Eş yükselti çizgisi
    const q = line(v), k = Math.round(q), slope = Math.hypot(line(r) - q, line(d) - q), l = k && slope > 2e-3 ? clamp(1.1 - Math.abs(q - k) / slope, 0, 1) * (up ? (dark ? 0.62 : 0.5) : 0.26) * (bare ? 1 : clamp((quietX[x] ** 2 + quietY[y] ** 2 - 0.7) * 2, 0, 1)) : 0
    const R = up ? lit : dark ? black : ink, S = sh > 0 ? shine : dark ? black : up ? core : ink, L = up ? (dark ? glow : core) : ink, A = 1 - (1 - a) * (1 - b), T = 1 - (1 - A) * (1 - l) || 1, o = n * 4
    for (let m = 0; m < 3; m++) px[o + m] = (L[m] * l + (S[m] * b + R[m] * a * (1 - b)) * (1 - l)) / T
    px[o + 3] = T * 255
  }
  g.putImageData(img, 0, 0)
}

/** gaps: satır satır hedefe oran; dry: sütun başına kuruluk. Kımıldarken (açılış, sürükleme) bir piksele bir örnek, durunca ekranın tam çözünürlüğü; bare: üstünde rakam yok (telefon) */
export function Relief({ gaps, dry, side, draft, bare }) {
  const [ref, { w, h }] = useSize(), cv = useRef(null), now = useRef(null), [theme] = useTheme(), reveal = useReveal(1100, w > 0 ? 1 : 0, 100), key = gaps.map((r) => r.map((v) => Math.round(v * 2e3)).join()).join("|"), cols = gaps[0].length
  useEffect(() => {
    const el = cv.current; if (!el || w < 50 || !Number.isFinite(gaps[0][0])) return undefined
    const draw = (v, sharp) => {
      const k = sharp ? Math.min(2, devicePixelRatio || 1) : 1, W = Math.round(w * k), H = Math.round(h * k); if (el.width !== W || el.height !== H) { el.width = W; el.height = H }
      now.current = v; paint(el.getContext("2d"), { w: W, h: H, k, cols, lines: gaps.length, gaps: v, dry, grow: gaps[0].map((_, i) => smooth(clamp(reveal * 1.7 - (side ? 12 : i) * 0.055, 0, 1))), c: paletteOf(el, theme), dark: theme === "dark", bare })
    }
    const from = now.current, far = from && Math.max(...gaps.map((r, q) => Math.max(...r.map((v, i) => Math.abs(v - from[q][i])))))
    if (draft || reveal < 1 || isCalm() || !from || from.length !== gaps.length || far < 0.002) { draw(gaps, !draft && reveal >= 1); return undefined }
    // Hedef ya da plan değişince toprak oturur: tepe iner, çukur dolar
    let id; const t0 = performance.now(), f = (t) => { const p = Math.min(1, (t - t0) / 620), e = smooth(p); draw(p < 1 ? gaps.map((r, q) => r.map((v, i) => from[q][i] + (v - from[q][i]) * e)) : gaps, p >= 1); if (p < 1) id = requestAnimationFrame(f) }
    id = requestAnimationFrame(f); return () => cancelAnimationFrame(id)
  }, [w, h, key, theme, reveal, draft, dry.join()]) // eslint-disable-line
  return <div ref={ref} className="pl-relief" data-side={side || undefined} aria-hidden="true"><canvas ref={cv} /></div>
}
