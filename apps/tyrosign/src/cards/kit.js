// Yüzeylerin ortak eli: ölçülü yazı, işaret, eser, karekod, küre ışığı.
import { artUrl } from "../art/draw.js"
import { ok } from "../art/util.js"
import { markInner } from "../brand/marks.jsx"
import { pal } from "../brand/palettes.js"
import { portraitUrl } from "../brand/portrait.js"
import { qr } from "../export/qr.js"

export const F = 'font-family="Onest Variable, Segoe UI, sans-serif"'
export const e = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;")
// Onest harf enleri (binde on, 400 ve 600 kalınlık arası): yazı ekrana çizilmeden sığdırılır
const CH = " abcçdefgğhıijklmnoöpqrsştuüvwxyzABCÇDEFGĞHIİJKLMNOÖPQRSŞTUÜVWXYZ0123456789.,:/@+-_·'&()"
const EN = [27, 56, 61, 55, 55, 61, 57, 37, 61, 61, 59, 22, 22, 25, 53, 23, 83, 59, 60, 60, 61, 61, 38, 51, 51, 37, 58, 58, 54, 84, 53, 60, 52, 68, 66, 70, 70, 72, 61, 60, 72, 72, 73, 27, 27, 56, 64, 58, 87, 75, 76, 76, 64, 76, 66, 65, 65, 58, 73, 73, 69, 98, 61, 62, 60, 66, 37, 56, 60, 63, 62, 62, 51, 62, 62, 26, 27, 26, 49, 98, 56, 45, 46, 26, 23, 69, 32, 32]
export const width = (s, size, track = 0) => { let w = 0; for (const c of String(s ?? "")) w += (EN[CH.indexOf(c)] ?? 58) / 100; return w * size + track * String(s ?? "").length }
/** Sığan en büyük boy: `size`dan başlar, `max` enini aşarsa küçülür */
export const fit = (s, size, max, track = 0) => { const w = width(s, size, track * size); return w > max ? +((size * max) / w).toFixed(3) : size }
/** En çok n satıra böl; dengeli kırar */
export function wrap(s, size, max, n = 2) {
  const w = String(s ?? "").trim().split(/\s+/); if (width(s, size) <= max || w.length < 2 || n < 2) return [w.join(" ")]
  let best = null; for (let k = 1; k < w.length; k++) { const a = w.slice(0, k).join(" "), b = w.slice(k).join(" "), m = Math.max(width(a, size), width(b, size)); if (!best || m < best.m) best = { m, l: [a, b] } }
  return best.l
}
/** o: weight, anchor, track (em), more */
export const text = (x, y, s, size, fill, { weight = 400, anchor, track = 0, more = "" } = {}) => (s ? `<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" fill="${fill}"${anchor ? ` text-anchor="${anchor}"` : ""}${track ? ` letter-spacing="${+(track * size).toFixed(3)}"` : ""} ${more}>${e(s)}</text>` : "")
export const mark = (i, x, y, size, color, o = "") => `<g data-ink="mark" transform="translate(${x} ${y}) scale(${size / 64})" ${o}>${markInner(i.companyId, color)}</g>`
export const art = (i, w, h, x, y, W, H, dark, quiet, o = "") => `<image href="${artUrl({ kind: i.art, seed: i.seed, palette: i.palette, w, h, dark, quiet })}" x="${x}" y="${y}" width="${W}" height="${H}" preserveAspectRatio="xMidYMid slice" ${o}/>`
export const face = (i, x, y, s, o = "", size = 320, dark = false) => `<image href="${e(portraitUrl(i, { size, dark }))}" x="${x}" y="${y}" width="${s}" height="${s}" preserveAspectRatio="xMidYMid slice" ${o}/>`
/** Karekod: her zaman açık zeminde koyu, dört modül boşlukla; köşeler hafif yuvarlak */
export const code = (i, url, x, y, size, { ground, round = 0.06, plate = true } = {}) => { if (!url) return ""; const l = pal(i.palette), q = qr(url), k = size / (q.n + 8); return `${plate ? `<rect x="${x}" y="${y}" width="${size}" height="${size}" rx="${size * round}" fill="${ground ?? l.ground}"/>` : ""}<path fill="${l.ink}" transform="translate(${x + 4 * k} ${y + 4 * k}) scale(${k})" d="${q.d}"/>` }
/** Karta giren üç bilgi: cep yoksa santral */
export const reach = (i) => { const on = (k) => !i.hidden.includes(k); return [on("phone") && i.phone ? i.phone : on("office") ? `${i.officePhone}${i.ext ? ` / ${i.ext}` : ""}` : "", on("mail") ? i.mail : "", on("web") ? i.web : ""].filter(Boolean) }
export const lines = (list, x, y, step, size, fill, o) => list.map((s, k) => text(x, +(y + k * step).toFixed(2), s, size, fill, o)).join("")
/** Eserin sarıldığı küre: sol üstten aydınlık, sağ altta gölge ve vurgu kenarı */
export function ball(i, p, cx, cy, r, { id = "k", px = 900, dark, shadow = 0.34 } = {}) {
  const ink = p.dark ? "#000000" : p.ink
  return `<defs><clipPath id="${id}c"><circle cx="${cx}" cy="${cy}" r="${r}"/></clipPath><radialGradient id="${id}a" cx=".34" cy=".28" r=".82"><stop offset="0" stop-color="#fff" stop-opacity="${p.dark ? 0.12 : 0.26}"/><stop offset=".34" stop-color="#fff" stop-opacity=".05"/><stop offset=".68" stop-color="${ink}" stop-opacity=".12"/><stop offset="1" stop-color="${ink}" stop-opacity=".72"/></radialGradient><radialGradient id="${id}s"><stop offset=".55" stop-color="${ink}" stop-opacity="${shadow}"/><stop offset="1" stop-color="${ink}" stop-opacity="0"/></radialGradient><linearGradient id="${id}r" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".7"/><stop offset=".4" stop-color="#fff" stop-opacity="0"/><stop offset=".72" stop-color="${p.accent}" stop-opacity="0"/><stop offset="1" stop-color="${ok(p.accent, "#ffffff", 0.35)}" stop-opacity=".95"/></linearGradient></defs><ellipse cx="${cx + r * 0.16}" cy="${cy + r * 0.26}" rx="${r * 1.22}" ry="${r * 1.16}" fill="url(#${id}s)"/><g clip-path="url(#${id}c)">${art(i, px, px, cx - r, cy - r, 2 * r, 2 * r, dark)}</g><circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#${id}a)"/><circle cx="${cx}" cy="${cy}" r="${r * 0.994}" fill="none" stroke="url(#${id}r)" stroke-width="${r * 0.012}"/>`
}
