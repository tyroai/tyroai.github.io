// Hakediş akışı: her tel sabit bir tutar. Satış mürekkep olarak küreye girer, pay ışık olarak bayilere çıkar.
// Eksenler: u akış yönü, v akışa dik (telefonda u aşağı akar). Işığın vardığı yer, onay zincirinin neresinde olduğudur.
import { rng, sum } from "@tyro/ui"
import { needsEye, STEPS, TIERS } from "@/state/index.js"

const NICE = [5, 10, 20, 25, 50, 100, 200, 250, 500, 750, 1000, 2000]
/** Bir telin değeri (₺): akışta ~900 tel olsun */
export const threadOf = (gross) => NICE.find((x) => gross / x <= 1150) ?? 2500
export const KINDS = [["first", "İlk satış"], ["renew", "Yenileme"], ["bonus", "Prim"]]

/** rows: hakedişler · f: { L, src: [v0,v1], lane: [v0,v1], orb: {u,v}, fan, end } → { lanes, kinds, unit, gates } */
export function build(rows, f) {
  const unit = threadOf(sum(rows, (r) => r.gross)), r = rng("akis"), count = (x) => Math.round(x / unit), list = TIERS.slice().reverse().flatMap((t) => rows.filter((p) => p.tier === t.id))
  const TIER_GAP = 12, tiers = new Set(list.map((p) => p.tier)).size, room = f.lane[1] - f.lane[0] - (tiers - 1) * TIER_GAP, gap = Math.min(2.5, (room * 0.22) / Math.max(1, list.length)), least = Math.min(3.2, (room * 0.4) / Math.max(1, list.length)), net = sum(list, (p) => Math.max(0, p.net)) || 1
  const k = (room - list.length * (gap + least)) / net
  let v = f.lane[0], last = null
  const lanes = list.map((p) => {
    if (last && last !== p.tier) v += TIER_GAP
    last = p.tier
    const v0 = v, v1 = v + least + Math.max(0, p.net) * k; v = v1 + gap
    const n = [count(p.first), count(p.renew), count(p.bonus)], keep = Math.max(1, count(p.net)), all = Math.max(keep, sum(n)), claw = Math.min(all - keep, count(p.claw)), out = []
    for (let i = 0; i < all; i++) { let kind = i < n[0] ? 0 : i < n[0] + n[1] ? 1 : 2; if (all === keep && sum(n) === 0) kind = 0; out.push({ kind, r: r(), q: r() }) }
    // hangi teller kesintiye düşer: türlere yayılarak
    const order = out.map((t, i) => [t.q, i]).sort((a, b) => a[0] - b[0]).map((x) => x[1])
    order.forEach((i, j) => { out[i].fate = j < keep ? "net" : j < keep + claw ? "iade" : "marka" })
    return { p, v0, v1, mid: (v0 + v1) / 2, threads: out }
  })
  // Kaynakta türe göre, kürede bayiye göre dizilirler: aradaki örgü bu yüzden
  const total = sum(lanes, (l) => l.threads.length) || 1, kinds = KINDS.map(([id, label], i) => ({ id, label, n: sum(lanes, (l) => l.threads.filter((t) => t.kind === i).length), sum: sum(rows, (p) => p[id]) })).filter((x) => x.n)
  const span = f.src[1] - f.src[0] - (kinds.length - 1) * 30
  let s = f.src[0]
  for (const x of kinds) { x.v0 = s; x.v1 = s + (span * x.n) / total; s = x.v1 + 30; x.i = 0 }
  let rank = 0
  for (const l of lanes) {
    const net2 = l.threads.filter((t) => t.fate === "net").length; let j = 0
    for (const t of l.threads) {
      const x = kinds.find((z) => z.id === KINDS[t.kind][0]) ?? kinds[0]
      t.s = x.v0 + ((x.i++ + 0.5) / x.n) * (x.v1 - x.v0) + (t.r - 0.5) * 3
      t.o = f.orb.v + ((rank++ + 0.5) / total - 0.5) * f.waist
      if (t.fate === "net") t.v = l.v0 + 0.6 + ((j++ + 0.5) / net2) * Math.max(0.6, l.v1 - l.v0 - 1.2)
    }
  }
  const step = (f.end - f.fan) / STEPS.length, gates = STEPS.slice(0, -1).map((x, i) => ({ ...x, i, u: f.fan + step * (i + 1) }))
  return { lanes, kinds, unit, gates, step }
}
const stop = (i, flow, f) => (i < 0 ? f.fan : i >= STEPS.length - 1 ? f.end : flow.gates[i].u - 5)
/** Işığın vardığı yer: adım −1 kürenin önünde bekler, son adım kanalın sonuna varır. Ara değer iki kapı arasıdır */
export const frontOf = (step, flow, f) => { const i = Math.floor(step), k = step - i, a = stop(i, flow, f); return k ? a + (stop(i + 1, flow, f) - a) * k : a }

/** s: { w, h, dpr, phone, f, flow, front: Map(id → adım), focus, preview: Set, reveal, color, dark } */
export function paint(cv, s) {
  const W = Math.round(s.w * s.dpr), H = Math.round(s.h * s.dpr), g = cv.getContext("2d"), { f, flow, color: c, dark } = s
  if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H }
  g.setTransform(s.dpr, 0, 0, s.dpr, 0, 0); g.clearRect(0, 0, s.w, s.h)
  if (s.phone) g.transform(0, 1, 1, 0, 0, 0)
  const V = s.phone ? s.w : s.h, at = (l) => frontOf(s.front.get(l.p.id) ?? -1, flow, f), reach = f.start - 20 + (f.end - f.start + 40) * s.reveal, dim = (l) => (s.focus && s.focus !== l.p.id ? 0.16 : 1), o = f.orb
  const flowTo = (u) => u <= reach
  // Boş kanallar: ışığın gideceği cam yollar
  g.save(); g.globalAlpha = Math.min(1, s.reveal * 2 - 0.6 > 0 ? s.reveal * 2 - 0.6 : 0)
  for (const l of flow.lanes) { const q = g.createLinearGradient(0, l.v0, 0, l.v1); q.addColorStop(0, c.lineHi); q.addColorStop(1, c.line); g.fillStyle = q; g.globalAlpha = (dim(l) < 1 ? 0.35 : 1) * Math.max(0, Math.min(1, s.reveal * 2 - 0.6)); const u0 = Math.max(f.fan, at(l)); if (f.end > u0) g.fillRect(u0, l.v0, f.end - u0, l.v1 - l.v0) }
  g.restore()
  g.save(); g.beginPath(); g.rect(f.start - 10, -10, reach - f.start + 10, V + 20); g.clip(); g.lineCap = "round"; g.lineWidth = 0.95
  // Işığın havuzu: kürenin önündeki hale
  const halo = g.createRadialGradient(o.u + 8, o.v, 6, o.u + 8, o.v, 190); halo.addColorStop(0, c.a(c.hi, dark ? 0.5 : 0.75)); halo.addColorStop(0.4, c.a(c.hi, dark ? 0.14 : 0.2)); halo.addColorStop(1, c.a(c.hi, 0)); g.fillStyle = halo; g.fillRect(o.u - 190, o.v - 190, 380, 380)
  // Kesinti: ışığa dönmeden düşen teller
  const mid = (o.u + f.fan) / 2, sink = f.sink
  for (const l of flow.lanes) for (const kind of ["marka", "iade"]) {
    const ts = l.threads.filter((t) => t.fate === kind); if (!ts.length) continue
    const q = g.createLinearGradient(0, o.v, 0, sink), tone = kind === "iade" ? c.bad : c.ink3; q.addColorStop(0, c.a(tone, 0)); q.addColorStop(0.22, c.a(tone, (kind === "iade" ? 0.75 : 0.34) * (s.phone ? 0.5 : 1))); q.addColorStop(0.7, c.a(tone, (kind === "iade" ? 0.55 : 0.2) * (s.phone ? 0.5 : 1))); q.addColorStop(1, c.a(tone, 0))
    g.strokeStyle = q; g.globalAlpha = dim(l); g.beginPath()
    for (const t of ts) { const u = mid - 34 + t.r * 58 + (kind === "iade" ? 44 : 0), bend = o.v + (sink - o.v) * (0.42 + t.q * 0.1); g.moveTo(o.u + 10, t.o); g.bezierCurveTo(o.u + 46, t.o, u, o.v + 20, u, bend); g.lineTo(u + (t.q - 0.5) * 16, sink) }
    g.stroke()
  }
  // Giren mürekkep
  const inn = g.createLinearGradient(f.start, 0, o.u, 0); inn.addColorStop(0, c.a(c.ink, 0.02)); inn.addColorStop(0.16, c.a(c.ink, dark ? 0.3 : 0.34)); inn.addColorStop(0.8, c.a(c.ink, dark ? 0.42 : 0.5)); inn.addColorStop(1, c.a(c.ink, 0.7))
  const three = (l, draw, base) => { for (let k = 0; k < 3; k++) { g.beginPath(); let any = false; l.threads.forEach((t, i) => { if (i % 3 === k && draw(t)) any = true }); if (any) g.stroke() } } // üç geçiş: teller üst üste bindikçe koyulaşır
  g.strokeStyle = inn
  for (const l of flow.lanes) { g.globalAlpha = dim(l) * (s.focus === l.p.id ? 1 : 0.62); g.lineWidth = s.focus === l.p.id ? 1.3 : 0.9; three(l, (t) => { g.moveTo(f.start - 6, t.s); g.bezierCurveTo(f.start + (o.u - f.start) * 0.5, t.s, f.start + (o.u - f.start) * 0.52, t.o, o.u, t.o); return true }) }
  // Çıkan ışık
  if (dark) g.globalCompositeOperation = "lighter"
  for (const l of flow.lanes) {
    const { p } = l, on = s.focus === p.id, u1 = Math.min(at(l), reach), done = p.step >= 3 && !s.preview.has(p.id), mine = (p.status === "onay" && !p.odd) || s.preview.has(p.id), q = g.createLinearGradient(o.u, 0, f.fan + flow.step, 0)
    const tone = p.status === "itiraz" ? c.warn : needsEye(p) ? c.bad : done ? c.ink : c.light
    q.addColorStop(0, c.a(c.hi, dark ? 0.6 : 0.9)); q.addColorStop(0.34, c.a(done ? c.light : tone, dark ? 0.34 : 0.55)); q.addColorStop(1, c.a(tone, done ? (dark ? 0.5 : 0.72) : mine ? (dark ? 0.46 : 0.82) : dark ? 0.24 : 0.36))
    g.strokeStyle = q; g.lineWidth = on ? 1.5 : 1; g.globalAlpha = dim(l)
    three(l, (t) => { if (t.fate !== "net") return false; g.moveTo(o.u, t.o); g.bezierCurveTo(o.u + (f.fan - o.u) * 0.52, t.o, o.u + (f.fan - o.u) * 0.5, t.v, f.fan, t.v); if (u1 > f.fan) g.lineTo(u1, t.v); return true })
    // Kapıda biriken ışık
    if (!done && p.step >= 0 && flowTo(u1) && u1 > f.fan) { const len = mine ? 62 : 26, b = g.createLinearGradient(u1 - len, 0, u1, 0); b.addColorStop(0, c.a(tone, 0)); b.addColorStop(1, c.a(mine ? (dark ? c.hi : c.light) : tone, mine ? (dark ? 0.6 : 0.95) : dark ? 0.3 : 0.6)); g.fillStyle = b; g.fillRect(u1 - len, l.v0, len, l.v1 - l.v0) }
  }
  g.globalCompositeOperation = "source-over"
  // Cam kanalın sol üstten aldığı parlama: telleri boruya toplar
  for (const l of flow.lanes) { const th = l.v1 - l.v0, u1 = Math.min(at(l), reach); if (th < 3.4 || u1 <= f.fan) continue; const q = g.createLinearGradient(0, l.v0, 0, l.v1); q.addColorStop(0, "rgba(255,255,255,0)"); q.addColorStop(0.2, `rgba(255,255,255,${dark ? 0.2 : 0.42})`); q.addColorStop(0.5, "rgba(255,255,255,0)"); q.addColorStop(1, `rgba(0,0,0,${dark ? 0.3 : 0.14})`); g.globalAlpha = dim(l); g.fillStyle = q; g.fillRect(f.fan - 6, l.v0, u1 - f.fan + 6, th) }
  // İtiraz düğüm olur, inceleme kelepçe, sıra dışı iade halka: üçü de topluca geçmez
  for (const l of flow.lanes) {
    if (!needsEye(l.p)) continue
    const u = at(l) - 15, v = l.mid, r = Math.max(4.2, Math.min(9, (l.v1 - l.v0) * 0.42)); g.globalAlpha = dim(l); g.strokeStyle = l.p.status === "itiraz" ? c.warn : c.bad; g.fillStyle = c.paper
    if (l.p.hold) { g.lineWidth = 2.4; g.beginPath(); g.moveTo(u - 3, v - r - 3); g.lineTo(u - 3, v + r + 3); g.moveTo(u + 3, v - r - 3); g.lineTo(u + 3, v + r + 3); g.stroke() } else if (l.p.status !== "itiraz") { g.beginPath(); g.arc(u, v, r + 1, 0, 7); g.fill(); g.lineWidth = 2; g.stroke(); g.fillStyle = c.bad; g.beginPath(); g.arc(u, v, Math.max(1.5, r * 0.3), 0, 7); g.fill() } else { g.beginPath(); g.arc(u, v, r + 1.5, 0, 7); g.fill(); g.lineWidth = 1.5; for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(u, v, r, r * 0.42, (i * Math.PI) / 3 + 0.3, 0, 7); g.stroke() } }
  }
  g.restore()
}
