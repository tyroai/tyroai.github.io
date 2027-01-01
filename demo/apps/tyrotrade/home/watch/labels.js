// Adlar gemiye yapışır: o anda nerede ise adı orada. Çakışanlar birbirini iter, itilen ince çizgiyle gemisine bağlı kalır.
import { money } from "@tyro/ui"
import { DAY, fmtSpan, HOUR } from "../state/time.js"
import { AT, burnedAt, nodesOf, yAt } from "./geo.js"
import { alpha } from "./ink.js"
import { hullSize } from "./hull.js"

const widths = new Map()
export function widthOf(g, font, text) { const k = font + text; if (!widths.has(k)) { g.font = font; widths.set(k, g.measureText(text).width) } return widths.get(k) }
/** Yazı tipi yüklenince ölçüler yeniden alınır */
export const forget = () => widths.clear()
const usd = (v) => money(v, "USD")

/** İşin kısa işareti: yalnız rakam. Cümlesi ipucunda. */
function signOf(s, v, T, now, moved) {
  if (moved && T < v[AT.end] && s.stage !== "done") { const b = burnedAt(v, T, now); if (b > 500) return [usd(b), "bad"] }
  const n = s.handled ? null : s.needs[0]
  if (!n || moved) return null
  return n.kind === "eta" ? [`+${s.report.days} d`, "warn"] : n.kind === "laycan" ? [`${Math.round((s.loadEta - s.laycan.to + 23 * HOUR) / DAY)} d late`, "bad"] : n.kind === "document" ? ["draft", "warn"] : null
}

/** Her geminin T anındaki yeri ve adının yeri */
export function placesOf({ g, x, T, now, w, c, shapes, ships, byPort, phone, moved, right, big, prices }) {
  const out = []
  for (const s of ships) {
    const v = shapes.get(s.id)
    if (!v || v[AT.show] < 0.02) continue
    const n = nodesOf(v), when = T < v[AT.load] ? "before" : T > v[AT.end] ? "after" : "on", y0 = yAt(n, T), size = hullSize(s.tons, phone ? 0.95 : (byPort ? 0.88 : 1) * big), b = burnedAt(v, T, now), hw = b ? 1 + (b * v[AT.th]) / 2 : 1
    const p = { id: s.id, s, v, when, size, flat: when !== "on" || Math.abs(yAt(n, T + HOUR * 3) - y0) < 0.3, x: when === "before" ? x(v[AT.load]) + size * 0.3 : when === "after" ? x(v[AT.done]) : x(T), y: when === "before" ? v[AT.yL] : when === "after" ? v[AT.yB] : y0, hw }
    const need = s.needs.length > 0 && !s.handled; p.big = big; const bold = `${need ? 620 : 500} ${12 * big}px ${c.font}`, thin = `440 ${11.5 * big}px ${c.font}`
    p.name = s.label; p.port = byPort || s.stage === "open" || when === "after" || (moved && when === "before") ? "" : s.to; p.bold = bold; p.thin = thin; p.need = need; p.sign = signOf(s, v, T, now, moved)
    p.w = widthOf(g, bold, p.name) + (p.port ? 6 + widthOf(g, thin, p.port) : 0) + (p.sign ? 8 + widthOf(g, `600 ${11.5 * big}px ${c.font}`, p.sign[0]) : 0)
    p.lx = when === "after" ? p.x + 10 : p.x + size / 2 + 8; p.ly = when === "after" ? p.y : p.y - (p.flat ? Math.max(p.hw, 1 + (burnedAt(v, x.invert(p.lx + p.w), now) * v[AT.th]) / 2) + 9 : 5)
    const max = w - right - p.w
    if (p.lx > max && when !== "after") p.lx = Math.max(p.x - size / 2 - 8 - p.w, Math.min(max, p.lx))
    p.off = p.x < -10 || p.x > w - 20 || p.lx > w - 30
    out.push(p)
  }
  // Adın üstüne başka bir gövde düşüyorsa ad geminin soluna geçer; bitmiş geminin adı şimdiye değecekse çizgisinin üstüne
  const nowX = x(now), v0 = (p) => p.v
  for (const p of out) {
    if (byPort && p.when === "on" && out.some((o) => o !== p && o.when === "before" && o.x > p.lx - o.size && o.x - o.size / 2 < p.lx + p.w && Math.abs(o.y - p.ly - 5) < 17)) { p.lx = p.x - p.size / 2 - 8 - p.w; p.ly = p.y + 10 }
    if (p.when === "after" && burnedAt(v0(p), T, now) > 100) { p.lx = p.x - p.w - 6; p.ly = p.y - (v0(p)[AT.total] * v0(p)[AT.th]) / 2 - 10 }
    else if (p.when === "after" && ((p.x < nowX && p.lx + p.w > nowX - 24) || p.lx + p.w > w - right - 14)) { p.lx = Math.min(p.x, w - right - 14) - p.w; p.ly = p.y - 11; p.off = p.x > w - 10 }
  }
  // Geriye bakarken yüklenmemiş gemiler kıyıda yığılır: yer bulamayanın adı yazılmaz, gövdesi kalır
  if (moved && T < now) {
    const kept = out.filter((p) => p.when !== "before" && !p.off), over = (a, b) => Math.abs(a.ly - b.ly) < 15 * big && a.lx < b.lx + b.w + 8 && b.lx < a.lx + a.w + 8
    for (const p of out.filter((q) => q.when === "before" && !q.off).sort((a, b) => b.need - a.need || a.x - b.x)) { if (kept.some((q) => over(p, q))) p.off = true; else kept.push(p) }
  }
  // Çakışma: aynı yerdeki adlar dikeyde en az 15 px açılır
  out.forEach((p) => { p.home = p.ly })
  const list = out.filter((p) => !p.off).sort((a, b) => a.ly - b.ly)
  for (let pass = 0; pass < 14; pass++) for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
    const a = list[i], b = list[j], gap = 15 * big - (b.ly - a.ly)
    if (gap <= 0 || a.lx > b.lx + b.w + 6 || b.lx > a.lx + a.w + 6) continue
    const ka = a.flat && a.when === "on" ? 0.25 : 0.5, kb = b.flat && b.when === "on" ? 0.25 : 0.5
    a.ly -= (gap * ka) / (ka + kb) / 1.5; b.ly += (gap * kb) / (ka + kb) / 1.5
  }
  // Fiyat başka bir adın üstüne düşecekse alevin ucundan kendi adının yanına geçer
  for (const p of out) {
    const q = prices.get(p.id)
    if (!q || p.when !== "on" || p.sign || p.off || !out.some((o) => o !== p && !o.off && Math.abs(o.ly - q.y) < 14 * big && o.lx < q.x + q.w + 4 && o.lx + o.w > q.x - 4)) continue
    p.sign = [q.text, "bad"]; p.w += 8 + widthOf(g, `600 ${11.5 * big}px ${c.font}`, q.text); p.inline = true
  }
  return out
}

/** Adı yazar; dokunma alanını döndürür */
export function label({ g, c }, p, a, strong) {
  if (p.off || a < 0.02) return
  g.save(); g.globalAlpha = a; g.textBaseline = "middle"; g.lineJoin = "round"
  const far = Math.abs(p.ly - p.home) > 7 && p.when === "on"
  if (far) { g.strokeStyle = c.ink4; g.lineWidth = 1; g.beginPath(); g.moveTo(p.x + p.size / 2 + 1, p.y - 3); g.lineTo(p.lx - 3, p.ly); g.stroke() }
  let px = p.lx
  const say = (t, font, tone) => { g.font = font; g.strokeStyle = alpha(c.paper, 0.82); g.lineWidth = 3.5; g.strokeText(t, px, p.ly); g.fillStyle = tone; g.fillText(t, px, p.ly); px += widthOf(g, font, t) }
  say(p.name, p.bold, p.need || strong ? c.ink : p.when === "after" ? c.ink3 : c.ink2)
  if (p.port) { px += 6; say(p.port, p.thin, c.ink3) }
  if (p.sign) { px += 8; say(p.sign[0], `600 ${11.5 * p.big}px ${c.font}`, c[p.sign[1]]) }
  g.restore()
}
/** Alevin ucundaki para ve fitilin ucundaki süre */
export function priceAt({ g, c, w }, end, text, size) {
  const font = `560 ${size}px ${c.font}`, wide = widthOf(g, font, text)
  return { x: Math.min(end.tip + 5, w - wide - 10), y: end.y + 0.5, w: wide, text, font }
}
export function price({ g, c }, q, a) {
  if (a < 0.02) return
  g.save(); g.globalAlpha = a; g.textBaseline = "middle"; g.lineJoin = "round"; g.font = q.font
  g.strokeStyle = alpha(c.paper, 0.85); g.lineWidth = 4; g.strokeText(q.text, q.x, q.y); g.fillStyle = c.bad; g.fillText(q.text, q.x, q.y); g.restore()
}
/** Kalan izinli süre: şimdiden fitilin bittiği ana kıskaç, rakamı gölgede kalan yanda */
export function timeLeft({ g, x, c }, v, now, a) {
  const due = v[AT.due]
  if (due <= now || due - now > 6 * DAY || due > v[AT.done] || v[AT.notice] > now) return
  const t = fmtSpan(due - now), x0 = x(now), x1 = x(due), y = yAt(nodesOf(v), now) + 9
  g.save(); g.globalAlpha = a; g.textAlign = "right"; g.textBaseline = "middle"; g.lineJoin = "round"; g.font = `600 11.5px ${c.font}`; g.strokeStyle = alpha(c.paper, 0.85); g.lineWidth = 3.5
  g.strokeText(t, x0 - 6, y + 4); g.fillStyle = c.warn; g.fillText(t, x0 - 6, y + 4)
  g.strokeStyle = c.warn; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.lineTo(x1, y - 4); g.stroke(); g.restore()
}
