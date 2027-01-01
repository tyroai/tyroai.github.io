// Kartvizitin hesapları: eldeki deste, okutma ve baskı öncesi denetim. Hepsi aynı kayıttan.
import { addDays, daysBetween, iso, parseIso, sum } from "@tyro/ui"
import { qr } from "../export/qr.js"
import { surfaceSvg } from "../cards/index.jsx"
import { contrast, pal } from "../brand/index.js"
import { cardUrl, identity, identityAt, KEY_LABEL, printOf, scansOf, T } from "../state/index.js"
import { PALETTES } from "../brand/index.js"
import { ARTS } from "../art/index.jsx"
import { CARDS, PAPERS } from "../cards/index.jsx"

const INFO = ["name", "role", "companyId", "officeId", "mail", "phone"], LOOK = ["palette", "card", "art"], NAMES = { palette: PALETTES, card: CARDS, art: ARTS, paper: PAPERS }
const say = (i, k) => (NAMES[k] ? NAMES[k].find((x) => x.id === i[k])?.label : { companyId: i.companyName, officeId: i.city }[k] ?? i[k]) || "yok"
/** Basılı deste → { left, qty, used, at, old, info: [fark], look: [fark], burn: [{ d, left }], end, perWeek } ya da null */
export function deckOf(id) {
  const p = printOf(id)
  if (!p) return null
  const now = identity(id), old = { ...identityAt(id, p.sealNo), paper: p.paper }, diff = (keys) => keys.filter((k) => now[k] !== old[k]).map((k) => ({ key: k, label: KEY_LABEL[k], from: say(old, k), to: say(now, k) }))
  const weeks = scansOf(id).filter((w) => w.d > p.at), total = sum(weeks, (w) => w.n + 0.5) || 1, burn = [{ d: p.at, left: p.qty }]
  let gone = 0; for (const w of weeks) { gone += ((w.n + 0.5) / total) * p.used; burn.push({ d: w.d, left: Math.round(p.qty - gone) }) }
  const left = p.qty - p.used, perWeek = (p.used / Math.max(1, daysBetween(parseIso(p.at), T))) * 7
  return { ...p, left, old, info: diff(INFO), look: diff(LOOK), burn, perWeek, end: iso(addDays(T, Math.round((left / perWeek) * 7))) }
}
export const scanTotals = (id) => { const l = scansOf(id), n = sum(l, (x) => x.n), saved = sum(l, (x) => x.saved); return { list: l, n, saved, rate: n ? saved / n : 0 } }

let probe
/** Baskı öncesi denetim: ölçüler çizimin kendisinden okunur → [{ id, label, value, ok, tip }] */
export function preflight(i) {
  const svgs = ["card-front", "card-back"].map((s) => surfaceSvg(i, s, { url: cardUrl(i.id) }))
  probe ??= document.body.appendChild(Object.assign(document.createElement("div"), { style: "position:fixed;left:-9999px;top:0;width:850px;visibility:hidden", ariaHidden: "true" }))
  let small = 99, near = 99, code = 0
  for (const svg of svgs) {
    probe.innerHTML = svg; const el = probe.firstElementChild; el.style.width = "850px"; el.style.height = "550px"; const box = el.getBoundingClientRect(), mm = 85 / box.width
    for (const t of el.querySelectorAll("text")) { if (!t.textContent.trim()) continue; const m = t.getScreenCTM(), k = Math.hypot(m.b, m.a), r = t.getBoundingClientRect(); small = Math.min(small, parseFloat(getComputedStyle(t).fontSize) * k * mm * (72 / 25.4)); near = Math.min(near, r.left - box.left, r.top - box.top, box.right - r.right, box.bottom - r.bottom) }
    const n = qr(cardUrl(i.id)).n; for (const q of el.querySelectorAll("path")) if (q.getAttribute("d")?.length > 2500) { const r = q.getBoundingClientRect(); if (Math.abs(r.width - r.height) < 1) code = Math.max(code, (r.width * mm) / n) }
  }
  probe.innerHTML = ""
  const p = pal(i.palette), c = contrast(p.ink, p.ground), f = (v, d = 1) => v.toLocaleString("tr-TR", { maximumFractionDigits: d }), safe = (near * 85) / 850
  return [
    { id: "tasma", label: "Taşma", value: "3 mm", ok: true, tip: "Renk kesimin 3 mm dışına taşar" },
    { id: "pay", label: "İç pay", value: `${f(safe)} mm`, ok: safe >= 3, tip: "Yazının kesime en yakın yeri, en az 3 mm" },
    { id: "yazi", label: "En küçük yazı", value: `${f(small)} pt`, ok: small >= 5.4, tip: "Baskıda okunur sınır 5,5 punto" },
    { id: "kod", label: "Karekod noktası", value: code ? `${f(code, 2)} mm` : "yok", ok: code >= 0.4, tip: "Telefon kamerası için en az 0,40 mm" },
    { id: "karsit", label: "Karşıtlık", value: `${f(c)} : 1`, ok: c >= 7, tip: "Yazı ile kâğıt arasındaki fark" },
  ]
}
