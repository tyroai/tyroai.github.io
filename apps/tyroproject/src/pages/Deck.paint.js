// Sunum çizimleri. Her biri: (g, w, h, P renkler, q 0..1 açılış, D, küre {x, y}) → tek görsel
import { clamp, curve, linear, rng, sum } from "@tyro/ui"
import { FULL, NOW, PROJECT, at } from "../state/index.js"
import { blend, rgba } from "./Milestones.paint.js"

const ease = (q, i, n, len = 0.55) => { const t = clamp((q - (i / Math.max(1, n)) * (1 - len)) / len, 0, 1); return 1 - (1 - t) ** 3 }
const halo = (g, P, x, y, r, a = 1) => { const f = g.createRadialGradient(x, y, 4, x, y, r); f.addColorStop(0, rgba(P["light-hi"], (P.dark ? 0.55 : 0.9) * a)); f.addColorStop(0.3, rgba(P.dark ? P.light : P["light-hi"], (P.dark ? 0.2 : 0.32) * a)); f.addColorStop(1, rgba(P["light-hi"], 0)); g.fillStyle = f; g.fillRect(x - r, y - r, r * 2, r * 2) }
/** Sıkışmanın sıcaklığı: her ekranda aynı kor */
const ember = (g, P, r, a) => { const f = g.createRadialGradient(0, 0, 0, 0, 0, r); for (const [t, v] of [[0, 1], [0.34, 0.66], [0.58, 0.28], [0.8, 0.07], [1, 0]]) f.addColorStop(t, rgba([255, 112 - 30 * t, 62], Math.min(1, v * a))); if (P.dark) g.globalCompositeOperation = "lighter"; g.fillStyle = f; g.fillRect(-r, -r, 2 * r, 2 * r) }
const lit = (g, P) => { if (P.dark) g.globalCompositeOperation = "lighter" }

// ── 1. Durum: küreden projelerin olası bitişlerine açılan ışık
export function fanLayout(w, h, D) {
  const tight = w < 620, list = D.live().slice().sort((a, b) => a.finish.p50 - b.finish.p50), last = Math.max(...list.map((p) => Math.max(p.end, p.finish.all.at(-6))))
  const x = linear([NOW * 7, last], [w * (tight ? 0.1 : 0.11), w - (tight ? 26 : 190)]), top = h * (tight ? 0.24 : 0.24), bot = h - (tight ? 170 : 150)
  return { tight, list, x, y: (i) => top + ((bot - top) * i) / Math.max(1, list.length - 1), orb: { x: x(NOW * 7), y: top + (bot - top) * 0.56 } }
}
export function paintFan(g, w, h, P, q, D) {
  const L = fanLayout(w, h, D), { x, y, orb, list } = L
  halo(g, P, orb.x, orb.y, Math.min(420, w * 0.4), q)
  list.forEach((p, i) => {
    const t = ease(q, i, list.length), c = P.pr[p.id].base, yy = y(i), runs = p.finish.all, r = rng(`isik:${p.id}`), n = runs.length
    g.save(); lit(g, P)
    for (let j = 0; j < n; j += 2) {
      const d = runs[j], late = d > p.end, ex = orb.x + (x(d) - orb.x) * t, ey = orb.y + (yy + r.gauss() * 3.4 - orb.y) * t, bend = orb.x + (ex - orb.x) * (0.3 + r() * 0.1), grad = g.createLinearGradient(orb.x, 0, ex, 0), tone = late ? (P.dark ? P["light-hi"] : P["light-ink"]) : blend(c, P["ink-3"], 0.1), k = P.dark ? 0.7 : 1
      grad.addColorStop(0, rgba(P.light, 0.02)); grad.addColorStop(0.16, rgba(P.light, 0.13 * k)); grad.addColorStop(0.7, rgba(c, 0.2 * k)); grad.addColorStop(1, rgba(tone, 0.5 * k))
      g.strokeStyle = grad; g.lineWidth = 0.8; g.beginPath(); g.moveTo(orb.x, orb.y); g.bezierCurveTo(bend, ey, bend, ey, ex, ey); g.stroke()
      if (t > 0.96) { g.fillStyle = rgba(tone, late ? 0.85 : 0.4); g.beginPath(); g.arc(ex, ey, late ? 1.5 : 1.1, 0, 7); g.fill() }
    }
    g.restore()
    // Söz: ışığın geçmemesi gereken kapı
    if (t > 0.6) { const a = (t - 0.6) / 0.4, sx = x(p.end); g.save(); g.globalAlpha = a; g.strokeStyle = rgba(P.paper); g.lineWidth = 5; g.lineCap = "round"; g.beginPath(); g.moveTo(sx, yy - 9); g.lineTo(sx, yy + 9); g.stroke(); g.shadowColor = P.dark ? "#000" : "rgba(20,16,48,.4)"; g.shadowBlur = 5 * g.dpr; g.shadowOffsetX = 1.5 * g.dpr; g.shadowOffsetY = 3 * g.dpr; g.strokeStyle = rgba(P.ink); g.lineWidth = 2.4; g.stroke(); g.restore() }
  })
}

// ── 3. Kabarmalar: sıkışan kişinin ipi; %100 yüksüğüne sığmayınca şişer
const ROPE = [-2, 13]
export function ropeLayout(w, h, D) {
  const tight = w < 620, ids = [...new Set(D.bulges().map((b) => b.p))].slice(0, 4), calm = ids.length === 0
  if (calm) ids.push(...[...D.people()].sort((a, b) => b.occupancy - a.occupancy).slice(0, 3).map((p) => p.id))
  // Kısa ekranda ipler incelir, araları açılır: yüzde üstteki ipe değmez
  const low = !tight && h < 700
  const x = linear(ROPE, [tight ? 58 : 150, w - (tight ? 14 : 60)]), top = h * (tight ? 0.22 : low ? 0.23 : 0.25), bot = h - (tight ? 175 : low ? 138 : 150), gap = (bot - top) / ids.length
  return { ids, calm, x, y: (i) => top + gap * (i + 0.5), half: Math.min(gap * (low || tight ? 0.195 : 0.23), 44), row: gap, orb: { x: x(NOW), y: top + gap * (ids.length > 1 ? Math.ceil(ids.length / 2) : 0.98) } }
}
export function paintRopes(g, w, h, P, q, D) {
  const L = ropeLayout(w, h, D), { x, half } = L, a = x(ROPE[0]) - 60, b = w + 10, X0 = x(NOW), y0 = L.y(0) - half * 1.5, y1 = L.y(L.ids.length - 1) + half * 1.5, ray = g.createLinearGradient(0, y0, 0, y1)
  ray.addColorStop(0, rgba(P.light, 0)); ray.addColorStop(0.5, rgba(P.light, 0.8)); ray.addColorStop(1, rgba(P.light, 0))
  L.ids.forEach((id, i) => {
    const yy = L.y(i), fill = D.fill(id), v = (px) => { const wk = x.invert(px) - 0.5, k = Math.floor(wk), t = wk - k, s = t * t * (3 - 2 * t); return (fill[at(k)] ?? 0) * (1 - s) + (fill[at(k + 1)] ?? 0) * s }, t = ease(q, i, L.ids.length, 0.7), end = a + (b - a) * t
    for (const z of D.bulgesOf(id)) if (z.w1 >= 0) { const cx = (x(z.w0) + x(z.w1 + 1)) / 2; g.save(); g.globalAlpha = t; g.translate(cx, yy); g.scale(1 + z.weeks * 0.35, 1); ember(g, P, half * (1.5 + z.peak * 0.75), (P.dark ? 0.9 : 0.8) * Math.min(1, 0.3 + (z.peak - 1))); g.restore() }
    // Yüksük: kişinin tam haftası
    for (const s of [-1, 1]) { g.save(); g.setLineDash([2, 5]); g.lineCap = "round"; g.strokeStyle = rgba(P["ink-3"], 0.75); g.lineWidth = 1.2; g.beginPath(); g.moveTo(a, yy + s * half); g.lineTo(end, yy + s * half); g.stroke(); g.restore() }
    const r = rng(`ip:${id}`), N = 46, strands = Array.from({ length: N }, (_, j) => ({ o: ((j + 0.5) / N) * 2 - 1, p: r.between(0, 6.28), f: r.between(0.02, 0.034), lw: r.between(0.9, 2), k: r.between(-0.45, 0.45), q: r.between(0.55, 1) }))
    const owner = (o, wk) => { const xs = D.cell(id, wk).segs, all = sum(xs, (s) => s.pct); let z = ((o + 1) / 2) * all; for (const s of xs) { z -= s.pct; if (z <= 0) return s.pr } return null }
    const body = []; for (let px = a; px <= end; px += 8) body.push([px, Math.max(1.5, v(px) * half)])
    if (body.length > 2) { g.save(); const f = new Path2D(`${curve(body.map(([p, e]) => [p, yy - e]))}L${curve([...body].reverse().map(([p, e]) => [p, yy + e])).slice(1)}Z`); g.shadowColor = P.dark ? "rgba(0,0,0,.85)" : "rgba(22,18,50,.3)"; g.shadowBlur = 16 * g.dpr; g.shadowOffsetX = 5 * g.dpr; g.shadowOffsetY = 13 * g.dpr; g.fillStyle = rgba(blend(P.paper, P.ink, P.dark ? 0.1 : 0.06)); g.fill(f); g.restore()
      // Gerilen ipliklerin arasından kor görünür
      for (const z of D.bulgesOf(id)) if (z.w1 >= 0) { g.save(); g.clip(f); g.translate((x(z.w0) + x(z.w1 + 1)) / 2, yy); g.scale(1 + z.weeks * 0.35, 1); ember(g, P, half * (1.2 + z.peak * 0.6), t * (P.dark ? 1 : 0.86) * Math.min(1, 0.34 + (z.peak - 1) * 0.9)); g.restore() } }
    for (const s of strands) {
      for (let wk = ROPE[0] - 4; wk <= ROPE[1] + 1; wk++) {
        const pr = wk < ROPE[0] ? owner(s.o, ROPE[0]) : owner(s.o, Math.min(39, wk)), x0 = Math.max(a, x(wk + s.k)), x1 = Math.min(end, x(wk + 1 + s.k) + 1)
        if (x1 <= x0) continue
        const past = wk < 0, c = pr ? (past ? blend(P.pr[pr].base, P["ink-2"], 0.75) : P.pr[pr].base) : P["ink-4"], hot = v((x0 + x1) / 2) > FULL
        g.strokeStyle = rgba(hot && P.dark ? blend(c, [255, 255, 255], 0.2) : c, s.q * (pr ? 0.95 : 0.4)); g.lineWidth = s.lw; g.beginPath()
        for (let i = 0, k = Math.max(1, Math.ceil((x1 - x0) / 6)); i <= k; i++) { const px = x0 + ((x1 - x0) * i) / k, e = Math.max(1.5, v(px) * half), u = yy + (s.o * 0.94 + Math.sin(px * s.f + s.p) * 0.13) * e; if (!i) g.moveTo(px, u); else g.lineTo(px, u) }
        g.stroke()
      }
    }
    if (body.length > 2) { const sh = g.createLinearGradient(0, yy - half * 1.5, 0, yy + half * 1.5); sh.addColorStop(0, "rgba(255,255,255,.34)"); sh.addColorStop(0.45, "rgba(255,255,255,0)"); sh.addColorStop(1, "rgba(0,0,0,.3)"); g.fillStyle = sh; g.fill(new Path2D(`${curve(body.map(([p, e]) => [p, yy - e]))}L${curve([...body].reverse().map(([p, e]) => [p, yy + e])).slice(1)}Z`)) }
  })
  g.strokeStyle = ray; g.lineWidth = 1.4; g.beginPath(); g.moveTo(X0, y0); g.lineTo(X0, y0 + (y1 - y0) * q); g.stroke()
  halo(g, P, L.orb.x, L.orb.y, 90, q)
}

// ── 5. Bütçe: harcanan mürekkep, harcanacak ışık, üstünde tavan
const CASH = [-26, 39]
/** Tavanını belirgin aşan proje (%2 üstü) */
export const burst = (p) => p.budget.bust
export function moneyLayout(w, h, D) {
  const tight = w < 620, live = D.live().slice().sort((a, b) => Number(burst(a)) - Number(burst(b)) || b.w0 - a.w0), t = D.totals()
  const at2 = (p, wk) => { const ws = p.budget.weeks, r = ws[Math.min(ws.length - 1, wk - ws[0].w)]; return !r || wk < ws[0].w ? 0 : r.ahead ?? r.spent }, weeks = Array.from({ length: CASH[1] - CASH[0] + 1 }, (_, i) => CASH[0] + i)
  const x = linear(CASH, [0, w - (tight ? 16 : 190)]), y = linear([0, Math.max(t.cap, t.eac) * 1.02], [h - (tight ? 170 : 150), h * (tight ? 0.27 : 0.25)]), stack = []
  let base = weeks.map(() => 0)
  for (const p of live) { const top = weeks.map((wk, i) => base[i] + at2(p, wk)); stack.push({ p, base, top }); base = top }
  const now = weeks.indexOf(0)
  return { tight, x, y, t, stack, weeks, total: base, orb: { x: x(NOW), y: y(base[now]) } }
}
export function paintMoney(g, w, h, P, q, D) {
  const { x, y, t, stack, weeks, total, orb } = moneyLayout(w, h, D), base = y(0), end = x(CASH[1]), X0 = x(NOW), pts = (a) => weeks.map((wk, i) => [x(wk), y(a[i])])
  halo(g, P, orb.x, orb.y, 260, q)
  g.save(); g.beginPath(); g.rect(X0 - X0 * q, 0, (end - X0) * q + X0 * q, h); g.clip()
  for (const { p, base: lo, top } of stack) {
    const c = P.pr[p.id].base, over = burst(p), f = g.createLinearGradient(0, 0, end, 0), n = X0 / end, body = new Path2D(`${curve(pts(top))}L${curve([...pts(lo)].reverse()).slice(1)}Z`), tone = over ? P.bad : c
    f.addColorStop(0, rgba(P.ink, P.dark ? 0.05 : 0.03)); f.addColorStop(n, rgba(P.ink, P.dark ? 0.14 : 0.1)); f.addColorStop(Math.min(1, n + 0.02), rgba(tone, P.dark ? 0.72 : 0.42)); if (P.dark) f.addColorStop(Math.min(1, n + 0.3), rgba(tone, 0.42)); f.addColorStop(1, rgba(tone, over ? 0.5 : P.dark ? 0.24 : 0.24)); g.fillStyle = f; g.fill(body)
    // Kat izi: üstteki bant alttakine gölge düşürür
    g.save(); g.clip(body); g.shadowColor = P.dark ? "rgba(0,0,0,.8)" : "rgba(22,18,50,.3)"; g.shadowBlur = 9 * g.dpr; g.shadowOffsetX = 2 * g.dpr; g.shadowOffsetY = 5 * g.dpr; g.strokeStyle = "#000"; g.lineWidth = 2; g.stroke(new Path2D(curve(pts(top).map(([a, b]) => [a, b - 1.6])))); g.restore()
    // Bandın içindeki teller: para akışı
    const peak = Math.max(...top.map((v, i) => v - lo[i])), rows = Math.max(1, Math.round((base - y(peak)) / 3.6)), s = g.createLinearGradient(0, 0, end, 0)
    s.addColorStop(0, rgba(P["ink-2"], 0.1)); s.addColorStop(n, rgba(P["ink-2"], 0.62)); s.addColorStop(Math.min(1, n + 0.02), rgba(tone, 0.85)); s.addColorStop(1, rgba(tone, 0.55)); g.strokeStyle = s
    for (let k = 0; k < rows; k++) { g.lineWidth = k === 0 ? 1.4 : 0.7; g.globalAlpha = k === 0 ? 1 : 0.55; g.stroke(new Path2D(curve(pts(top.map((v, i) => v - (v - lo[i]) * (k / rows)))))) }
    g.globalAlpha = 1
  }
  const ridge = new Path2D(curve(pts(total))); g.save(); g.shadowColor = P.dark ? "rgba(0,0,0,.8)" : "rgba(22,18,50,.34)"; g.shadowBlur = 10 * g.dpr; g.shadowOffsetX = 2 * g.dpr; g.shadowOffsetY = 7 * g.dpr
  const r = g.createLinearGradient(0, 0, end, 0); r.addColorStop(0, rgba(P.ink, 0.5)); r.addColorStop(X0 / end, rgba(P.ink)); r.addColorStop(Math.min(1, X0 / end + 0.015), rgba(P["light-ink"])); r.addColorStop(1, rgba(P["light-ink"])); g.strokeStyle = r; g.lineWidth = 2.6; g.lineJoin = "round"; g.stroke(ridge); g.restore()
  // Beklenen: küreden yürüyen ışık sırtta parlar, geçmişte söner
  const live = g.createLinearGradient(X0, 0, end, 0); live.addColorStop(0, rgba(P["light-hi"], P.dark ? 1 : 0.9)); live.addColorStop(1, rgba(P.light, P.dark ? 0.5 : 0.28))
  g.save(); g.beginPath(); g.rect(X0, 0, end - X0 + 20, h); g.clip(); lit(g, P); g.lineJoin = "round"; g.strokeStyle = live; g.shadowColor = rgba(P.dark ? P["light-hi"] : P.light, 0.9); g.shadowBlur = (P.dark ? 22 : 12) * g.dpr; g.lineWidth = P.dark ? 2.2 : 1; g.stroke(ridge); g.restore()
  g.restore()
  // Tavan: gölgesi aşağı düşen kiriş
  const cy = y(t.cap), len = end * q; g.save(); g.shadowColor = P.dark ? "#000" : "rgba(22,18,50,.42)"; g.shadowBlur = 12 * g.dpr; g.shadowOffsetX = 3 * g.dpr; g.shadowOffsetY = 9 * g.dpr; g.fillStyle = rgba(P.ink); g.fillRect(end - len, cy - 3, len, 3); g.restore()
  if (q > 0.9) { const ey = y(total.at(-1)); g.strokeStyle = rgba(t.eac > t.cap ? P.bad : P["light-ink"], (q - 0.9) * 10); g.lineWidth = 1.5; g.beginPath(); g.moveTo(end + 7, cy); g.lineTo(end + 13, cy); g.lineTo(end + 13, ey); g.lineTo(end + 7, ey); g.stroke() }
}
export const nameOf = (pr) => PROJECT.get(pr).name
