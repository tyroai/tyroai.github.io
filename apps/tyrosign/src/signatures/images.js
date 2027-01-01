// İmzanın görselleri: her biri { svg, w, h, type } olarak çizilir, posta için iki kat yoğunlukta PNG/JPEG'e çevrilir.
// Çevrilen görsel önbellekte kalır; aynı imza bir daha çizilince doğrudan gerçek görsel kullanılır.
import { artUrl } from "../art/draw.js"
import { ok } from "../art/util.js"
import { markInner } from "../brand/marks.jsx"
import { pal } from "../brand/palettes.js"
import { portraitUrl } from "../brand/portrait.js"
import { bannerSvg } from "../cards/banner.js"
import { qr } from "../export/qr.js"
import { toCanvas } from "../export/raster.js"
import { cardUrl } from "../state/links.js"

const F = 'font-family="Onest Variable, Segoe UI, Helvetica, Arial, sans-serif"'
const e = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;")
const svg = (w, h, body, defs = "") => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" ${F}>${defs ? `<defs>${defs}</defs>` : ""}${body}</svg>`
const at = (id, x, y, size, color) => `<g transform="translate(${x} ${y}) scale(${size / 64})">${markInner(id, color)}</g>`
const PNG = "image/png", JPG = "image/jpeg"

/** Tek işaret; darkSafe ise kendi yuvarlak zemininde */
const mark = (i, size, color) => { const p = pal(i.palette), k = i.darkSafe ? size * (size < 24 ? 0.12 : 0.2) : 0; return { w: size, h: size, type: PNG, svg: svg(size, size, `${i.darkSafe ? `<circle cx="${size / 2}" cy="${size / 2}" r="${size / 2}" fill="${p.ground}"/>` : ""}${at(i.companyId, k, k, size - 2 * k, color ?? p.accent)}`) } }
/** Işığın çizgisi: işaret tepede, ışığı koni gibi aşağı döker. İşaret gizliyse yalnız çizgi kalır */
function axis(i, h) {
  if (h < 60) return mark(i, 26)
  const p = pal(i.palette), on = !i.hidden.includes("mark"), y = on ? 34 : 0
  return { w: 46, h, type: PNG, svg: svg(46, h, `<path d="M22 ${y}H24L42 ${h}H4Z" fill="url(#g)"/><rect x="22" y="${y}" width="2" height="${h - y}" rx="1" fill="url(#l)"/>${on ? `${i.darkSafe ? `<circle cx="23" cy="15" r="15" fill="${p.ground}"/>` : ""}${at(i.companyId, i.darkSafe ? 13 : 11, i.darkSafe ? 5 : 3, i.darkSafe ? 20 : 24, p.accent)}` : ""}`,
    `<linearGradient id="l" gradientUnits="userSpaceOnUse" x1="0" y1="${y}" x2="0" y2="${h}"><stop offset="0" stop-color="${p.accent}"/><stop offset=".6" stop-color="${p.second}"/><stop offset="1" stop-color="${p.second}" stop-opacity="0"/></linearGradient><linearGradient id="g" gradientUnits="userSpaceOnUse" x1="0" y1="${y}" x2="0" y2="${h}"><stop offset="0" stop-color="${p.accent}" stop-opacity=".5"/><stop offset=".5" stop-color="${p.second}" stop-opacity=".2"/><stop offset="1" stop-color="${p.second}" stop-opacity="0"/></linearGradient>`) }
}
/** Ekranda yazan unvan */
const roleText = (i) => (i.lang === "en" ? i.roleEn || i.role : i.lang === "both" && i.roleEn ? `${i.role} / ${i.roleEn}` : i.role) ?? ""
const pic = (i) => e(portraitUrl(i, { size: 320 }))
/** Tutulan daire: portrenin arkasından vurgu rengi hilal gibi çıkar. Siluet tam daire kalır (köşeler border-radius ile) */
const eclipse = (i, size) => { const p = pal(i.palette); return { w: size, h: size, type: JPG, photo: true, svg: svg(128, 128, `<rect width="128" height="128" fill="#fff"/><circle cx="64" cy="64" r="64" fill="url(#g)"/><g clip-path="url(#c)"><image href="${pic(i)}" x="0" y="0" width="116" height="116" preserveAspectRatio="xMidYMid slice"/></g>`, `<linearGradient id="g" x2="1" y2="1"><stop offset=".3" stop-color="${p.second}"/><stop offset=".85" stop-color="${p.accent}"/></linearGradient><clipPath id="c"><circle cx="58" cy="58" r="57.5"/></clipPath>`) } }
/** Ters imzanın boyu: uzun ad ve unvan alta inerse karo da uzar, işaret kesilmez */
export const tall = (i) => Math.max(136, 88 + 30 * Math.ceil(i.name.length / 19) + 21 * Math.ceil(roleText(i).length / 31))
/** Karonun içinden taşan dev işaret */
const tile = (i, w, h) => { const p = pal(i.palette); return { w, h, type: PNG, svg: svg(w, h, `<rect width="${w}" height="${h}" fill="${p.accent}"/>${at(i.companyId, w * 0.12, h - Math.min(h, 136) * 0.84, Math.min(h, 136) * 1.12, ok(p.accent, p.onAccent, 0.92))}`) } }
/** Kişinin eserinden şerit; solunda işaret ve şirketin adı */
const strip = (i, w, h, text = true) => { const p = pal(i.palette); return { w, h, type: JPG, svg: svg(w, h, `<image href="${artUrl({ kind: i.art, seed: i.seed, palette: i.palette, w: w * 2, h: text ? h * 2 : w * 0.5, quiet: text ? { x: 0, y: 0, w: 0.42, h: 1 } : null })}" y="${text ? 0 : -w * 0.12}" width="${w}" height="${text ? h : w / 4}"/>${text ? `${i.hidden.includes("mark") ? "" : at(i.companyId, 26, h / 2 - 18, 36, p.accent)}<text x="${i.hidden.includes("mark") ? 26 : 76}" y="${h / 2 + 7}" font-size="21" font-weight="600" letter-spacing="-.5" fill="${p.ink}">${e(i.companyName)}</text>` : ""}`) } }
/** Kare fotoğraf, köşesinde işaretin rozeti: dijital kartın yüzü */
function badge(i, size) {
  const p = pal(i.palette), on = !i.hidden.includes("mark"), r = size * 0.15, c = size - r - size * 0.07
  return { w: size, h: size, type: JPG, photo: true, svg: svg(size, size, `<rect width="${size}" height="${size}" fill="${p.tint}"/><image href="${pic(i)}" width="${size}" height="${size}" preserveAspectRatio="xMidYMid slice"/>${on && size > 60 ? `<circle cx="${c}" cy="${c}" r="${r}" fill="#fff"/>${at(i.companyId, c - r * 0.68, c - r * 0.68, r * 1.36, p.accent)}` : ""}`) }
}
/** Koyu küre: sol üstten hafif parlar, sağına demetin ışığı vurur. Koyu zeminde o ışıkla ve ince kenarıyla seçilir */
const dusk = (x, y, r, p) => ({
  body: `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#ob)"/><circle cx="${x}" cy="${y}" r="${r}" fill="url(#ol)"/><circle cx="${x}" cy="${y}" r="${r - 0.3}" fill="none" stroke="url(#or)" stroke-width=".7"/>`,
  defs: `<radialGradient id="ob" cx=".32" cy=".27" r=".82"><stop offset="0" stop-color="#4b4b57"/><stop offset=".34" stop-color="#1f1f26"/><stop offset="1" stop-color="#060608"/></radialGradient><radialGradient id="ol" cx="1.06" cy=".54" r=".74"><stop offset="0" stop-color="${p.accent}" stop-opacity=".95"/><stop offset=".4" stop-color="${p.accent}" stop-opacity=".42"/><stop offset="1" stop-color="${p.accent}" stop-opacity="0"/></radialGradient><linearGradient id="or" x1="0" y1="0" x2="1" y2=".7"><stop offset="0" stop-color="#fff" stop-opacity=".34"/><stop offset=".5" stop-color="#fff" stop-opacity=".06"/><stop offset="1" stop-color="${p.accent}" stop-opacity=".9"/></linearGradient>` })
/** Gece kartının ışığı: koyu küreden çıkar, sağa açılır, aşağıda zemine karışır. Eser ışık demeti değilse küre onun önünde durur */
function glow(i, w, h) {
  const p = pal(i.palette, true), on = !i.hidden.includes("mark"), from = { x: 0.27, y: 0.52, r: 0.26 }
  const href = artUrl({ kind: i.art, seed: i.seed, palette: i.palette, w: w * 3, h: h * 3, dark: true, from, quiet: i.art === "demet" ? null : { x: 0, y: 0, w: 0.3, h: 1 } })
  const fade = (id, x2, y2, a, b) => `<linearGradient id="${id}" x2="${x2}" y2="${y2}"><stop offset="${a}" stop-color="${p.ground}"/><stop offset="${b}" stop-color="${p.ground}" stop-opacity="0"/></linearGradient>`, o = dusk(w * from.x, h * from.y, h * from.r, p)
  return { w, h, type: JPG, svg: svg(w, h, `<rect width="${w}" height="${h}" fill="${p.ground}"/><image href="${href}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice"/><rect width="${w}" height="${h}" fill="url(#l)"/><rect width="${w}" height="${h}" fill="url(#b)"/>${o.body}${on ? `<circle cx="${w - 31}" cy="31" r="17" fill="${p.ground}" fill-opacity=".72"/>${at(i.companyId, w - 42, 20, 22, p.ink)}` : ""}`, `${fade("l", 1, 0, 0.01, i.art === "demet" ? 0.24 : 0.5)}<linearGradient id="b" x2="0" y2="1"><stop offset=".62" stop-color="${p.ground}" stop-opacity="0"/><stop offset=".99" stop-color="${p.ground}"/></linearGradient>${o.defs}`) }
}
/** Karekod karosu: kısa adreste ortasında işaret durur (yüksek düzeltme), uzun adreste yalın kalır */
function tileQr(i, size) {
  const p = pal(i.palette), url = cardUrl(i.id), hi = qr(url, "H"), logo = hi.n <= 41 && !i.hidden.includes("mark"), q = logo ? hi : qr(url), k = size / (q.n + 8), c = size / 2, r = size * 0.1
  return { w: size, h: size, type: PNG, svg: svg(size, size, `<rect width="${size}" height="${size}" rx="10" fill="#fff"/><path fill="${p.ink}" shape-rendering="crispEdges" transform="translate(${4 * k} ${4 * k}) scale(${k})" d="${q.d}"/>${logo ? `<circle cx="${c}" cy="${c}" r="${r + 3}" fill="#fff"/>${at(i.companyId, c - r, c - r, 2 * r, p.accent)}` : ""}`) }
}
/** Düğme işaretleri: 24'lük karede tek kalınlıkta çizgi */
const GLYPH = {
  web: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c5 5.6 5 12.4 0 18M12 3c-5 5.6-5 12.4 0 18"/>', linkedin: '<path d="M5.4 10v8.6M5.4 5.6v.1M10.6 18.6V10M10.6 13.8c0-5 7.8-5.2 7.8-.2v5"/>',
  qr: '<rect x="2.6" y="4.6" width="18.8" height="14.8" rx="2.8"/><circle cx="8.6" cy="10.4" r="2"/><path d="M5.6 15.8c.7-2.2 5.3-2.2 6 0M15 9.8h3M15 13.4h3"/>',
}
/** Tıklanan yuvarlak düğmeler. look: dolu (vurgu zemin) · sakin (açık zemin) · cizgi (beyaz zemin, ince halka) · gece (koyu zemin) */
function buttons(i, size, look, card) {
  const p = pal(i.palette, look === "gece"), [bg, ink, ring] = { dolu: [p.accent, p.onAccent], sakin: [ok(p.tint, "#ffffff", 0.35), p.accentInk], cizgi: ["#ffffff", p.accentInk, p.line], gece: [ok(p.ground, p.ink, 0.14), p.ink] }[look], g = size * 0.54, c = size / 2
  return Object.fromEntries(Object.entries(GLYPH).filter(([k]) => !i.hidden.includes(k) && (k !== "qr" || card)).map(([k, d]) => [`btn_${k}`, { w: size, h: size, type: PNG, svg: svg(size, size, `<circle cx="${c}" cy="${c}" r="${c - (ring ? 0.5 : 0)}" fill="${bg}"${ring ? ` stroke="${ring}"` : ""}/><g transform="translate(${c - g / 2} ${c - g / 2}) scale(${g / 24})" fill="none" stroke="${ink}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">${d}</g>`) }]))
}
/** İşaret kendi renkli karosunda: fotoğraf gizliyse dijital kartın yüzü olur */
const plate = (i, size) => { const p = pal(i.palette); return { w: size, h: size, type: PNG, svg: svg(size, size, `<rect width="${size}" height="${size}" rx="${size * 0.22}" fill="${p.accent}"/>${at(i.companyId, size * 0.24, size * 0.24, size * 0.52, p.onAccent)}`) } }
/** Fısıltının küresi */
const bead = (i, s) => { const p = pal(i.palette); return { w: s, h: s, type: PNG, svg: svg(s, s, `<circle cx="${s / 2}" cy="${s / 2}" r="${s / 2}" fill="url(#g)"/>`, `<radialGradient id="g" cx=".34" cy=".3" r=".85"><stop offset="0" stop-color="${ok(p.accent, "#ffffff", 0.55)}"/><stop offset=".45" stop-color="${p.accent}"/><stop offset="1" stop-color="${ok(p.accent, p.ink, 0.55)}"/></radialGradient>`) } }

/** İmzanın çizdiği görseller, addan parçaya */
const SET = {
  cizgi: (i, f) => (f ? { mark: axis(i, 132) } : { mark: axis(i, 26) }), antet: (i, f) => ({ mark: mark(i, f ? 22 : 18), ...(f ? buttons(i, 24, "cizgi") : null) }),
  dijital: (i, f) => ({ photo: badge(i, f ? 96 : 40), mark: plate(i, f ? 64 : 40), ...(f ? buttons(i, 28, "dolu", true) : null) }),
  portre: (i, f) => ({ photo: eclipse(i, f ? 128 : 46), mark: mark(i, f ? 20 : 18), ...(f ? buttons(i, 24, "sakin") : null) }), kurumsal: (i, f) => ({ mark: mark(i, f ? 64 : 32) }),
  ters: (i, f) => ({ mark: tile(i, f ? 124 : 44, f ? tall(i) : 44) }), afis: (i, f) => ({ strip: f ? strip(i, 600, 120) : strip(i, 320, 10, false) }),
  fisilti: (i) => ({ mark: bead(i, 10) }), gecekart: (i, f) => (f ? { mark: glow(i, 168, 84), ...buttons(i, 26, "gece") } : { mark: mark({ ...i, darkSafe: false }, 22, pal(i.palette, true).ink) }), karekod: (i, f) => ({ mark: mark(i, f ? 20 : 24), ...(f && !i.hidden.includes("qr") ? { qr: tileQr(i, 128) } : null) }),
}
export function picturesOf(i, variant = "full") {
  const full = variant === "full", out = (SET[i.signature] ?? SET.cizgi)(i, full)
  if (full && i.banner && !i.hidden.includes("banner")) { out.banner = { w: 600, h: 150, type: JPG, svg: bannerSvg(i.banner, { lang: i.lang }) }; delete out.strip }
  return out
}
const done = new Map(), busy = new Map()
/** Postaya giden dosya hafif olsun: PNG'de kenar tonları on altı basamağa iner (gözle ayırt edilmez, üçte bire sıkışır), JPEG bütçeye sığar */
async function press(x) {
  const c = await toCanvas(x.svg, x.w * 2, x.h * 2, x.type)
  if (x.type === JPG) { // afiş ve şerit 54 KB'ı aşmaz: çok ayrıntılı desende önce nitelik, sonra yoğunluk iner
    let out = ""
    for (const q of [0.72, 0.6, 0.48]) { out = c.toDataURL(JPG, q); if (out.length < (x.cap ?? 54) * 1024) return out }
    return (await toCanvas(x.svg, Math.round(x.w * 1.4), Math.round(x.h * 1.4))).toDataURL(JPG, 0.55)
  }
  const g = c.getContext("2d"), im = g.getImageData(0, 0, c.width, c.height), d = im.data
  for (let k = 0; k < d.length; k += 4) { const a = Math.round(d[k + 3] / 17) * 17; d[k + 3] = a; if (!a) d[k] = d[k + 1] = d[k + 2] = 0; else for (let n = 0; n < 3; n++) d[k + n] = Math.min(255, Math.round(d[k + n] / 6) * 6) }
  g.putImageData(im, 0, 0)
  return c.toDataURL(PNG)
}
const bake = (x) => {
  if (done.has(x.svg)) return done.get(x.svg)
  if (!busy.has(x.svg)) busy.set(x.svg, press(x).then((u) => { busy.delete(x.svg); if (done.size > 260) done.delete(done.keys().next().value); done.set(x.svg, u); return u }))
  return busy.get(x.svg)
}
/** Gerçek görseller hazır mı (hazırsa imza bir daha çevrilmeyi beklemez) */
export const baked = (i, variant) => Object.values(picturesOf(i, variant)).every((x) => done.has(x.svg))
/** Eş zamanlı görseller: çevrilmişse gerçek PNG/JPEG, değilse SVG önizleme */
export const quick = (i, variant) => Object.fromEntries(Object.entries(picturesOf(i, variant)).map(([k, x]) => [k, done.get(x.svg) ?? (x.photo && i.photo && !i.photo.startsWith("data:") ? i.photo : `data:image/svg+xml;charset=utf-8,${encodeURIComponent(x.svg)}`)]))
/** Posta için gerçek görseller: { mark, photo, banner, strip } PNG/JPEG data adresleri */
export async function signatureImages(i, { variant = "full" } = {}) {
  const set = Object.entries(picturesOf(i, variant)), urls = await Promise.all(set.map(([, x]) => bake(x)))
  return Object.fromEntries(set.map(([k], n) => [k, urls[n]]))
}
