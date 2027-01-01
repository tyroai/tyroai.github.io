// Balmumu: yükseklik haritasından hesaplanan gerçek kabartma. Işık, lambanın yerinden gelir; renk mührün paletidir.
// Halkadaki noktalar mührün numarasıdır (sayılabilir), çatlaklar mühürden sonra değişen alanlardır.
import { hash, rng } from "@tyro/ui"
import { markInner } from "../brand/marks.jsx"

const N = 320, C = N / 2, R0 = N * 0.4, DISC = 0.735
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t)

/** Kutu bulanıklığı (iki yön; soft: iz bırakmaz) */
function blur(src, r, soft) {
  let a = src, b = new Float32Array(src.length)
  for (let pass = 0; pass < (soft ? 4 : 2); pass++) for (const [step, line] of [[1, N], [N, 1]]) {
    for (let j = 0; j < N; j++) { let s = 0; const o = j * line; for (let i = -r; i <= r; i++) s += a[o + Math.min(N - 1, Math.max(0, i)) * step]; for (let i = 0; i < N; i++) { b[o + i * step] = s / (2 * r + 1); s += a[o + Math.min(N - 1, i + r + 1) * step] - a[o + Math.max(0, i - r) * step] } }
    ;[a, b] = [b, a === src ? new Float32Array(src.length) : a]
  }
  return a
}
const reliefs = new Map()
/** Şirket işareti + numara noktaları + halka → kabartma haritası (0..1) */
function relief(companyId, no) {
  const k = `${companyId}:${no}`
  if (!reliefs.has(k)) reliefs.set(k, (async () => {
    const r = (R0 * DISC) / N, dots = Array.from({ length: Math.min(60, no) }, (_, i) => { const a = -Math.PI / 2 + ((i - (Math.min(60, no) - 1) / 2) * Math.PI * 2) / Math.max(28, no); return `<circle cx="${50 + Math.cos(a) * r * 90}" cy="${50 + Math.sin(a) * r * 90}" r="1.05"/>` }).join("")
    const s = r * 100 * 1.2, svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${N}" height="${N}" viewBox="0 0 100 100"><circle cx="50" cy="50" r="${r * 80}" fill="none" stroke="#000" stroke-width=".6"/>${dots}<g transform="translate(${50 - s / 2} ${50 - s / 2}) scale(${s / 64})">${markInner(companyId, "#000")}</g></svg>`
    const img = new Image(); img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`; await img.decode()
    const c = document.createElement("canvas"); c.width = c.height = N; const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(img, 0, 0)
    const d = g.getImageData(0, 0, N, N).data, f = new Float32Array(N * N); for (let i = 0; i < f.length; i++) f[i] = d[i * 4 + 3] / 255
    return blur(f, 1)
  })())
  return reliefs.get(k)
}
/** Balmumunun kendi biçimi: aynı mühür hep aynı biçimde donar */
function shape(seed) {
  const r = rng(`mum:${seed}`), w = [[2, 0.03], [3, 0.034], [5, 0.02], [8, 0.011], [13, 0.006]].map(([n, a]) => [n, a * r.between(0.6, 1.3), r.between(0, 6.28)]), drip = r.between(0.5, 2.6), size = r.between(0.05, 0.1)
  const edge = new Float32Array(N * N), rad = new Float32Array(N * N), bump = new Float32Array(N * N)
  for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i++) {
    const dx = x - C + 0.5, dy = y - C + 0.5, a = Math.atan2(dy, dx), d = Math.hypot(dx, dy); let k = 1.02
    for (const [n, m, p] of w) k += m * Math.sin(a * n + p)
    const q = Math.abs(((a - drip + 9.42) % 6.283) - 3.1416); k += size * Math.exp(-q * q * 9)
    rad[i] = d / R0; edge[i] = d / (R0 * k); bump[i] = r() - 0.5
  }
  const soft = blur(bump, 11, true); for (let i = 0; i < soft.length; i++) soft[i] *= 2.6
  return { edge, rad, soft }
}
/** Çatlak: kenardan içeri yürüyen kırık çizgi → uzaklık ve çizgi boyunca konum */
function crack(seed, k) {
  const r = rng(`catlak:${seed}:${k}`), a = r.between(0, 6.28) + k * 2.2, through = k === 0, len = through ? 2.3 : r.between(0.75, 1.15), n = through ? 15 : 8, p = [[C + Math.cos(a) * R0 * 1.16, C + Math.sin(a) * R0 * 1.16]]
  let dir = a + Math.PI + r.between(-0.22, 0.22)
  for (let i = 0; i < n; i++) { dir += r.between(-0.5, 0.5); const back = a + Math.PI, t = dir - back; dir = back + t * 0.72; const q = p[p.length - 1], s = (R0 * len) / n; p.push([q[0] + Math.cos(dir) * s, q[1] + Math.sin(dir) * s]) }
  const dist = new Float32Array(N * N).fill(99), along = new Float32Array(N * N)
  for (let i = 0; i < n; i++) {
    const [ax, ay] = p[i], [bx, by] = p[i + 1], ux = bx - ax, uy = by - ay, l = ux * ux + uy * uy, m = 12
    for (let y = Math.max(0, Math.floor(Math.min(ay, by) - m)); y < Math.min(N, Math.max(ay, by) + m); y++) for (let x = Math.max(0, Math.floor(Math.min(ax, bx) - m)); x < Math.min(N, Math.max(ax, bx) + m); x++) {
      const t = Math.min(1, Math.max(0, ((x - ax) * ux + (y - ay) * uy) / l)), d = Math.hypot(x - ax - ux * t, y - ay - uy * t), q = y * N + x
      if (d < dist[q]) { dist[q] = d; along[q] = (i + t) / n }
    }
  }
  return { dist, along, wide: through ? 2.3 : 1.5 }
}

/**
 * Tek mühür. await waxOf({ company, no, color, seed }) → { canvas, paint({ lx, ly, melt, press, hot, cracks:[0..1…] }) }
 * lx, ly: lambaya doğru yön (−1..1) · melt: dökülen balmumunun yayılması · press: basılma · hot: sıcaklık
 */
export async function waxOf({ company, no, color, seed = `${company}${no}` }) {
  const map = await relief(company, no), deep = blur(map, 5), { edge, rad, soft } = shape(seed), fissures = []
  const canvas = document.createElement("canvas"); canvas.width = canvas.height = N
  const g = canvas.getContext("2d"), img = g.createImageData(N, N), px = img.data, h = new Float32Array(N * N), al = new Float32Array(N * N)
  const base = rgb(color), dark = mix(base, [18, 2, 8], 0.74), rich = mix(base, [60, 0, 10], 0.13), lit = mix(base, [255, 226, 212], 0.4), warm = Math.min(1, Math.max(0, (base[0] - base[2]) / 150)), glow = mix(mix(base, [255, 255, 255], 0.3), [255, 112, 38], 0.62 * warm), seen = {}
  let last = ""
  const paint = ({ lx = -0.5, ly = -0.6, melt = 1, press = 1, hot = 0, cracks = [] } = {}) => {
    const key = [lx.toFixed(2), ly.toFixed(2), melt.toFixed(3), press.toFixed(3), hot.toFixed(3), cracks.map((c) => c.toFixed(2)).join()].join("|")
    if (key === last) return canvas
    last = key
    cracks.forEach((c, k) => { if (c > 0 && !fissures[k]) fissures[k] = crack(seed, k) })
    const on = cracks.map((c, k) => (c > 0 ? [fissures[k], c * 1.02] : null)).filter(Boolean), grow = melt * (1 + 0.035 * press), form = `${melt.toFixed(3)}|${press.toFixed(3)}|${on.map((o) => o[1]).join()}`
    if (seen.form !== form) {
      seen.form = form
      for (let i = 0; i < h.length; i++) {
        const e = edge[i] / (grow || 0.001)
        if (e > 1.03) { h[i] = 0; al[i] = 0; continue }
        const q = rad[i], pool = Math.sqrt(Math.max(0, 1 - e ** 4.6)) * 0.86, floor = 0.4 + map[i] * 0.3 + Math.max(0, 0.05 * (1 - q * q * 1.6)), wall = sm(DISC - 0.012, DISC + 0.075, q), rim = Math.sqrt(Math.max(0, 1 - Math.max(0, (e - 0.88) / 0.12) ** 2.2)) * (0.9 + 0.1 * Math.sin(q * 9))
        let v = pool * (1 - press) + (floor * (1 - wall) + rim * wall) * press, a = 1 - sm(0.985, 1.012, e)
        for (const [f, c] of on) { if (f.along[i] > c || f.dist[i] > 11) continue; const w = f.wide * (1 - 0.55 * f.along[i] / c), d = f.dist[i]; v -= 0.34 * Math.exp(-((d / (w * 1.9)) ** 2)); a *= sm(w * 0.35, w * 0.95, d) }
        h[i] = v + soft[i] * (1 - press * 0.45); al[i] = a
      }
    }
    // Lamba yönü, yarım vektör ve iki parlama (geniş yağlı ışıltı + keskin nokta)
    const lz = 0.92, ll = Math.hypot(lx, ly, lz), Lx = lx / ll, Ly = ly / ll, Lz = lz / ll, hh = Math.hypot(Lx, Ly, Lz + 1), Hx = Lx / hh, Hy = Ly / hh, Hz = (Lz + 1) / hh, S = N * 0.052, body = mix(rich, glow, hot * 0.9), top = mix(lit, mix([255, 255, 255], [255, 190, 110], warm), hot * (0.45 + 0.35 * warm)), low = mix(dark, mix(base, [190, 40, 0], 0.4 * warm), hot * 0.8)
    for (let y = 1, i = N + 1; y < N - 1; y++, i += 2) for (let x = 1; x < N - 1; x++, i++) {
      const o = i * 4, a = al[i]
      if (a <= 0) { px[o + 3] = 0; continue }
      const nx = (h[i - 1] - h[i + 1]) * S, ny = (h[i - N] - h[i + N]) * S, k = 1 / Math.sqrt(nx * nx + ny * ny + 1), df = (nx * Lx + ny * Ly + Lz) * k, nh = Math.max(0, (nx * Hx + ny * Hy + Hz) * k), ao = rad[i] < DISC ? (deep[i] - map[i]) * press : 0, thin = sm(0.84, 1, edge[i] / (grow || 1))
      let t = df * 0.86 + 0.06 - Math.max(0, ao) * 0.42 + thin * 0.1 + hot * 0.12
      t = t < 0 ? 0 : t > 1 ? 1 : t
      const s2 = nh * nh, s8 = s2 * s2 * s2 * s2, s32 = s8 * s8 * s8 * s8, s64 = s32 * s32, spec = (s64 * s64 * 0.85 + s64 * 0.34 + s32 * 0.13) * (0.8 + hot * 0.7) * 255, lo = t < 0.62, q = lo ? t / 0.62 : (t - 0.62) / 0.38, A = lo ? low : body, B = lo ? body : top
      px[o] = A[0] + (B[0] - A[0]) * q + spec; px[o + 1] = A[1] + (B[1] - A[1]) * q + spec * 0.95; px[o + 2] = A[2] + (B[2] - A[2]) * q + spec * 0.9; px[o + 3] = a * 255
    }
    g.putImageData(img, 0, 0)
    return canvas
  }
  return { canvas, paint, id: hash(seed + color) }
}
