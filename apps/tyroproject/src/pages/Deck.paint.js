// Sunumun ilk slaytı: küreden projelerin olası bitişlerine açılan ışık. Öteki slaytlar Deck.scenes.jsx'te HTML ve SVG ile kurulur.
import { clamp, linear, rng } from "@tyro/ui"
import { NOW, PORTFOLIO, yarn } from "../state/index.js"

export const rgba = ([r, g, b], a = 1) => `rgba(${r | 0},${g | 0},${b | 0},${a})`
export const blend = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t)
/** Öğenin temasındaki renkler [r,g,b]: yazdırırken aydınlık çerçeveden okunabilsin diye öğeden alınır */
export function palette(el) {
  const i = document.createElement("i"), g = document.createElement("canvas").getContext("2d", { willReadFrequently: true })
  i.style.display = "none"; el.append(i)
  const rgb = (c) => { i.style.color = c; g.clearRect(0, 0, 1, 1); g.fillStyle = getComputedStyle(i).color; g.fillRect(0, 0, 1, 1); return [...g.getImageData(0, 0, 1, 1).data].slice(0, 3) }
  const v = Object.fromEntries(["ink", "ink-2", "ink-3", "ink-4", "paper", "light", "light-hi", "light-ink", "well", "good", "warn", "bad"].map((n) => [n, rgb(`var(--ty-${n})`)]))
  const pr = Object.fromEntries(PORTFOLIO.map((p) => [p.id, { base: rgb(yarn(p.id)), hi: rgb(`color-mix(in oklab, ${yarn(p.id)} 52%, white)`), lo: rgb(`color-mix(in oklab, ${yarn(p.id)} 58%, black)`) }]))
  i.remove()
  return { ...v, pr, dark: v.paper[0] < 90 }
}
/** Tuvali yoğunluğa göre kur */
export function prepare(c, w, h, dpr = Math.min(2, window.devicePixelRatio || 1)) {
  const W = Math.round(w * dpr), H = Math.round(h * dpr)
  if (c.width !== W || c.height !== H) { c.width = W; c.height = H }
  const g = c.getContext("2d")
  g.setTransform(dpr, 0, 0, dpr, 0, 0)
  g.clearRect(0, 0, w, h)
  g.dpr = dpr
  return g
}

const ease = (q, i, n, len = 0.55) => { const t = clamp((q - (i / Math.max(1, n)) * (1 - len)) / len, 0, 1); return 1 - (1 - t) ** 3 }
const lit = (g, P) => { if (P.dark) g.globalCompositeOperation = "lighter" }

// ── 1. Durum: küreden projelerin olası bitişlerine açılan ışık
export function fanLayout(w, h, D) {
  const tight = w < 620, list = D.live().slice().sort((a, b) => a.finish.p50 - b.finish.p50), last = Math.max(...list.map((p) => Math.max(p.end, p.finish.all.at(-6))))
  const x = linear([NOW * 7, last], [w * (tight ? 0.1 : 0.11), w - (tight ? 26 : 190)]), top = h * (tight ? 0.24 : 0.24), bot = h - (tight ? 170 : 150)
  return { tight, list, x, y: (i) => top + ((bot - top) * i) / Math.max(1, list.length - 1), orb: { x: x(NOW * 7), y: top + (bot - top) * 0.56 } }
}
export function paintFan(g, w, h, P, q, D) {
  const L = fanLayout(w, h, D), { x, y, orb, list } = L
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
