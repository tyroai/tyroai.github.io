// Sunum 2: ışığa tutulmuş kumaş. Her dikey şerit bir kişi, aşağısı gelecek; ipliğin sıklığı doluluğu, aradan geçen ışık boş kapasiteyi söyler.
import { clamp, linear, rng, sum } from "@tyro/ui"
import { FULL, TEAM, at } from "../state/index.js"
import { blend, rgba } from "./Milestones.paint.js"

const WEEKS = 12
/** En dolu solda, en boş sağda; şeridin eni kişinin hafta payı: kumaşın dokunmuş alanı tam olarak doluluk oranıdır */
export function clothLayout(w, h, D) {
  const tight = w < 620, x0 = tight ? 52 : Math.max(120, w * 0.11), x1 = w - (tight ? 16 : Math.max(72, w * 0.07)), top = h * (tight ? 0.25 : 0.235), bot = h - (tight ? 232 : 196)
  const list = TEAM.map((t) => D.person(t.id)).sort((a, b) => b.occupancy - a.occupancy || a.i - b.i), unit = (x1 - x0) / sum(list, (t) => t.base), cols = []
  let x = x0
  for (const p of list) { cols.push({ p, x, w: p.base * unit }); x += p.base * unit }
  return { tight, x0, x1, top, bot, cols, y: linear([0, WEEKS], [top + 5, bot]), floor: h - (tight ? 150 : 92), orb: { x: x0 - (tight ? 16 : 30), y: top } }
}
/** Bir kişinin atkıları: sıklık doluluk kadar, renk o an ne dokuyorsa → [{ y, pr, over }] */
function picks(D, p, L, gap) {
  const r = rng(`atki:${p.id}`), fill = D.fill(p.id), out = [], H = L.bot - L.top - 5
  const v = (t) => { const a = Math.floor(t - 0.5), s = clamp((t - 0.5 - a - 0.2) / 0.6, 0, 1), k = s * s * (3 - 2 * s), q = (i) => fill[at(clamp(i, 0, WEEKS - 1))] ?? 0; return q(a) * (1 - k) + q(a + 1) * k }
  let need = r() * 0.8
  for (let y = 0; y < H; y += 0.5) {
    const t = (y / H) * WEEKS, w = Math.min(WEEKS - 1, Math.floor(t)), load = v(t)
    need -= (Math.min(1, load) * 0.5) / gap
    if (need > 0) continue
    need += 1
    const c = D.cell(p.id, w), all = sum(c.segs, (s) => s.pct) + c.away
    let z = (t - w) * all, pr = null
    for (const s of c.segs) { z -= s.pct; if (z <= 0) { pr = s.pr; break } }
    if (all > 0) out.push({ y: L.top + 5 + y, pr, over: Math.max(0, load - 1), q: r.between(-0.5, 0.5) })
  }
  return out
}
const memo = new WeakMap()
function weave(D, L, gap) {
  const key = `${L.x0}|${L.x1}|${L.top}|${L.bot}`, m = memo.get(D)
  if (m?.key === key) return m.cols
  const cols = L.cols.map((c) => ({ ...c, picks: picks(D, c.p, L, gap) }))
  memo.set(D, { key, cols })
  return cols
}
/** Arkadaki ışık ve boş şeritlerden yere düşen payı */
function shine(g, P, L, cols, lit) {
  const { x0, x1, top, bot, floor } = L, dark = P.dark, hi = P["light-hi"], glow = dark ? P.light : hi, cx = (x0 + x1) / 2, R = L.tight ? (bot - top) * 0.62 : Math.min((x1 - x0) * 0.52, (bot - top) * 1.05)
  g.save(); g.translate(x0 + (x1 - x0) * 0.66, top + (bot - top) * 0.6); g.scale(L.tight ? 0.72 : 1.55, 1)
  const b = g.createRadialGradient(0, 0, 0, 0, 0, R)
  for (const [t, a] of dark ? [[0, 1], [0.26, 0.74], [0.6, 0.28], [1, 0]] : [[0, 1], [0.34, 0.66], [0.66, 0.24], [1, 0]]) b.addColorStop(t, rgba(dark ? blend(P.light, hi, 0.62 * (1 - t)) : glow, a * (0.25 + 0.75 * lit)))
  g.fillStyle = b; g.fillRect(-R, -R, 2 * R, 2 * R); g.restore()
  g.save(); if (dark) g.globalCompositeOperation = "lighter"
  for (const c of cols) {
    const free = clamp(1 - c.p.occupancy, 0, 1) ** 1.3 * lit, lean = ((c.x + c.w / 2 - cx) / (x1 - x0)) * 70, f = g.createLinearGradient(0, bot - 20, 0, floor), tone = dark ? hi : blend(hi, P.light, 0.5)
    if (free < 0.03) continue
    for (const [t, q] of [[0, 0], [0.24, 1], [0.5, 0.42], [1, 0]]) f.addColorStop(t, rgba(tone, q * free * (dark ? 0.24 : 0.3)))
    g.fillStyle = f
    for (const o of [0, c.w * 0.16, c.w * 0.42]) { g.beginPath(); g.moveTo(c.x - o * 0.2, bot - 20); g.lineTo(c.x + c.w + o * 0.2, bot - 20); g.lineTo(c.x + c.w + lean + o, floor); g.lineTo(c.x + lean - o, floor); g.fill() }
  }
  g.restore()
}
/** Atkı demeti: altı gölgede, üstü ışıkta */
function lay(s, path, rgb, gap, dark) {
  s.lineWidth = gap * 0.94; s.strokeStyle = rgba(blend(rgb, [0, 0, 0], dark ? 0.5 : 0.34)); s.save(); s.translate(0.3, 0.7); s.stroke(path); s.restore()
  s.lineWidth = gap * 0.74; s.strokeStyle = rgba(rgb); s.stroke(path)
  s.save(); s.translate(0, -gap * 0.2); s.lineWidth = gap * 0.24; s.strokeStyle = "rgba(255,255,255,.34)"; s.stroke(path); s.restore()
}
let sheet
export function paintCloth(g, w, h, P, q, D) {
  const L = clothLayout(w, h, D), { x0, x1, top, bot } = L, dark = P.dark, dpr = g.dpr, gap = L.tight ? 3.1 : 3.5, cols = weave(D, L, gap), front = top + (bot - top + 40) * q, hi = P["light-hi"], linen = dark ? [150, 146, 164] : [214, 206, 196]
  shine(g, P, L, cols, clamp((q - 0.25) / 0.75, 0, 1))
  // Kumaş ayrı tuvalde: kıvrımların gölgesi yalnız ipliğe düşsün
  sheet ??= document.createElement("canvas"); sheet.width = Math.round(w * dpr); sheet.height = Math.round(h * dpr)
  const s = sheet.getContext("2d"), sway = (x, y) => Math.sin(x * 0.011 + y * 0.006) * 3 * Math.max(0, (y - top) / (bot - top)) ** 1.5, warp = new Path2D(), dyes = new Map()
  s.setTransform(dpr, 0, 0, dpr, 0, 0); s.save(); s.beginPath(); s.rect(0, 0, w, front); s.clip()
  for (const c of cols) {
    const m = clamp(Math.round(c.w / 4.6), 2, 9), r = rng(`cozgu:${c.p.id}`)
    for (let k = 0; k < m; k++) { const x = c.x + ((k + 0.5) / m) * c.w, end = bot + 7 + r() * 13; warp.moveTo(x, top); warp.bezierCurveTo(x + sway(x, top + 120) * 0.3, top + (bot - top) * 0.4, x + sway(x, bot), bot - 60, x + sway(x, bot) + r.between(-1.5, 1.5), end) }
    for (const k of c.picks) {
      const key = k.pr ?? "", big = k.over * c.w * 0.42, d = sway(c.x + c.w / 2, k.y), a = c.x + 0.7 - big + d, e = c.x + c.w - 0.7 + big + d
      if (!dyes.has(key)) dyes.set(key, [new Path2D(), new Path2D()])
      const path = dyes.get(key)[k.over > FULL - 1 ? 1 : 0]
      path.moveTo(a, k.y + k.q); path.quadraticCurveTo((a + e) / 2, k.y + 1.1 + k.q, e, k.y - k.q)
    }
  }
  s.lineCap = "round"; s.lineWidth = 0.9; s.strokeStyle = rgba(linen, dark ? 0.5 : 1); s.stroke(warp)
  for (const layer of [0, 1]) for (const [pr, paths] of dyes) lay(s, paths[layer], pr ? P.pr[pr].base : linen, gap, dark)
  s.restore(); s.save(); s.globalCompositeOperation = "source-atop"
  const fold = s.createLinearGradient(x0, 0, x1, 0), N = 36
  for (let i = 0; i <= N; i++) { const z = Math.sin((i / N) * 21) * 0.6 + Math.sin((i / N) * 9 + 1) * 0.4; fold.addColorStop(i / N, z > 0 ? `rgba(255,255,255,${z * (dark ? 0.1 : 0.16)})` : `rgba(8,4,30,${-z * (dark ? 0.42 : 0.2)})`) }
  s.fillStyle = fold; s.fillRect(0, top, w, bot - top + 40)
  const fall = s.createLinearGradient(0, top, 0, bot)
  fall.addColorStop(0, `rgba(8,4,30,${dark ? 0.5 : 0.3})`); fall.addColorStop(0.07, "rgba(8,4,30,0)"); fall.addColorStop(0.6, "rgba(8,4,30,0)"); fall.addColorStop(1, rgba(hi, dark ? 0.3 : 0.2)); s.fillStyle = fall; s.fillRect(0, top, w, bot - top + 40)
  s.restore()
  // Sıkışan yer: gerilen ipliğin arkasında kor; bir kısmı önüne vurur
  const ember = (k0) => {
    const k = k0 * (L.tight ? 0.6 : dark ? 0.86 : 1)
    for (const z of D.bulges()) {
      const c = cols.find((o) => o.p.id === z.p)
      if (!c || z.w0 >= WEEKS) continue
      const y = (L.y(Math.max(0, z.w0)) + L.y(Math.min(WEEKS, z.w1 + 1))) / 2, ry = Math.max(26, (L.y(1) - L.y(0)) * z.weeks * 0.5 + 30), rx = c.w * (1.25 + 0.9 * (z.peak - 1)) + 14, a = k * clamp((front - y) / 60, 0, 1) * Math.min(1, 0.45 + (z.peak - 1)), f = g.createRadialGradient(0, 0, 0, 0, 0, rx)
      for (const [t, v] of [[0, 1], [0.3, 0.7], [0.52, 0.34], [0.76, 0.09], [1, 0]]) f.addColorStop(t, rgba([255, 110 - 26 * t, 60], a * v))
      g.save(); if (dark) g.globalCompositeOperation = "lighter"; g.translate(c.x + c.w / 2, y); g.scale(1, ry / rx); g.fillStyle = f; g.fillRect(-rx, -rx, 2 * rx, 2 * rx); g.restore()
    }
  }
  ember(1)
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.shadowColor = dark ? "rgba(0,0,0,.7)" : "rgba(22,18,50,.3)"; g.shadowBlur = 16 * dpr; g.shadowOffsetX = 5 * dpr; g.shadowOffsetY = 12 * dpr; g.drawImage(sheet, 0, 0); g.restore()
  ember(dark ? 0.42 : 0.34)
  // Askı: bugünün çizgisi
  const a = x0 - (L.tight ? 8 : 16), e = a + (x1 + (L.tight ? 6 : 16) - a) * Math.min(1, q * 2.2), rod = g.createLinearGradient(0, top - 4, 0, top + 4), metal = dark ? [[96, 94, 112], [44, 43, 54], [16, 16, 22]] : [[92, 92, 106], [26, 26, 34], [6, 6, 10]]
  metal.forEach((c, i) => rod.addColorStop(i / 2, rgba(c)))
  g.save(); g.shadowColor = dark ? "#000" : "rgba(22,18,50,.4)"; g.shadowBlur = 8 * dpr; g.shadowOffsetX = 2 * dpr; g.shadowOffsetY = 6 * dpr; g.fillStyle = rod; g.beginPath(); g.roundRect(a, top - 4, e - a, 8, 4); g.fill(); g.restore()
}
