// İmzanın görselleri: her biri { svg, w, h, type } olarak çizilir, posta için iki kat yoğunlukta PNG/JPEG'e çevrilir.
// Çevrilen görsel önbellekte kalır; aynı imza bir daha çizilince doğrudan gerçek görsel kullanılır.
import { artUrl } from "../art/draw.js"
import { ok } from "../art/util.js"
import { markInner } from "../brand/marks.jsx"
import { pal } from "../brand/palettes.js"
import { portraitUrl } from "../brand/portrait.js"
import { bannerSvg } from "../cards/banner.js"
import { toCanvas } from "../export/raster.js"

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
/** Damga: çevresinde şirket, şehir ve mühür numarası döner; mürekkebin tutmadığı yerler tohumdan */
function stamp(i, size, rule = 0) {
  const p = pal(i.palette), text = `${i.companyName} · ${i.city} · No ${i.seal?.no ?? 1} · `, small = size < 80
  let dots = "", a = [...i.slug].reduce((x, c) => (x * 31 + c.charCodeAt(0)) >>> 0, 7)
  for (let k = 0; k < 90; k++) { a = (Math.imul(a, 1664525) + 1013904223) >>> 0; const x = a % 140, y = (a >>> 9) % 140; dots += `<circle cx="${x}" cy="${y}" r="${(((a >>> 18) % 10) / 10) ** 2 * 1.5 + 0.25}"/>` }
  const ring = small ? `<circle cx="70" cy="70" r="64" fill="none" stroke="${p.accent}" stroke-width="6"/>${at(i.companyId, 32, 32, 76, p.accent)}` : `<circle cx="70" cy="70" r="66" fill="none" stroke="${p.accent}" stroke-width="3.4"/><circle cx="70" cy="70" r="42" fill="none" stroke="${p.accent}" stroke-width="1.3"/><path id="c" d="M70 70m-49.5 0a49.5 49.5 0 1 1 99 0a49.5 49.5 0 1 1 -99 0" fill="none"/><text font-size="12.6" font-weight="640" fill="${p.accent}"><textPath href="#c" textLength="306" lengthAdjust="spacing">${e(text)}</textPath></text>${at(i.companyId, 44, 44, 52, p.accent)}`
  return { w: size, h: size, type: PNG, svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 140 140" ${F}><defs><mask id="m"><rect width="140" height="140" fill="#fff"/><g fill="#000">${dots}</g></mask></defs>${i.darkSafe ? `<circle cx="70" cy="70" r="70" fill="${p.ground}"/>` : ""}${rule ? `<path d="M0 ${rule}H124" stroke="${p.ink}" stroke-width="${140 / size}"/>` : ""}<g mask="url(#m)" transform="rotate(-14 70 70)">${ring}</g></svg>` }
}
/** Ekranda yazan unvan: uzunsa imza çizgisi bir satır aşağı iner, damganın içinden geçen çizgi de */
const roleText = (i) => (i.lang === "en" ? i.roleEn || i.role : i.lang === "both" && i.roleEn ? `${i.role} / ${i.roleEn}` : i.role) ?? ""
const pic = (i) => e(portraitUrl(i, { size: 320 }))
/** Tutulan daire: portrenin arkasından vurgu rengi hilal gibi çıkar. Siluet tam daire kalır (köşeler border-radius ile) */
const eclipse = (i, size) => { const p = pal(i.palette); return { w: size, h: size, type: JPG, photo: true, svg: svg(128, 128, `<rect width="128" height="128" fill="#fff"/><circle cx="64" cy="64" r="64" fill="url(#g)"/><g clip-path="url(#c)"><image href="${pic(i)}" x="0" y="0" width="116" height="116" preserveAspectRatio="xMidYMid slice"/></g>`, `<linearGradient id="g" x2="1" y2="1"><stop offset=".3" stop-color="${p.second}"/><stop offset=".85" stop-color="${p.accent}"/></linearGradient><clipPath id="c"><circle cx="58" cy="58" r="57.5"/></clipPath>`) } }
/** Vesikalık: dik kadraj */
const passport = (i, w, h) => ({ w, h, type: JPG, photo: true, svg: svg(w, h, `<rect width="${w}" height="${h}" fill="${pal(i.palette).tint}"/><image href="${pic(i)}" x="${(w - h) / 2}" width="${h}" height="${h}" preserveAspectRatio="xMidYMid slice"/>`) })
/** Ters imzanın boyu: uzun ad ve unvan alta inerse karo da uzar, işaret kesilmez */
export const tall = (i) => Math.max(136, 88 + 30 * Math.ceil(i.name.length / 19) + 21 * Math.ceil(roleText(i).length / 31))
/** Karonun içinden taşan dev işaret */
const tile = (i, w, h) => { const p = pal(i.palette); return { w, h, type: PNG, svg: svg(w, h, `<rect width="${w}" height="${h}" fill="${p.accent}"/>${at(i.companyId, w * 0.12, h - Math.min(h, 136) * 0.84, Math.min(h, 136) * 1.12, ok(p.accent, p.onAccent, 0.92))}`) } }
/** Kişinin eserinden şerit; solunda işaret ve şirketin adı */
const strip = (i, w, h, text = true) => { const p = pal(i.palette); return { w, h, type: JPG, svg: svg(w, h, `<image href="${artUrl({ kind: i.art, seed: i.seed, palette: i.palette, w: w * 2, h: text ? h * 2 : w * 0.5, quiet: text ? { x: 0, y: 0, w: 0.42, h: 1 } : null })}" y="${text ? 0 : -w * 0.12}" width="${w}" height="${text ? h : w / 4}"/>${text ? `${i.hidden.includes("mark") ? "" : at(i.companyId, 26, h / 2 - 18, 36, p.accent)}<text x="${i.hidden.includes("mark") ? 26 : 76}" y="${h / 2 + 7}" font-size="21" font-weight="600" letter-spacing="-.5" fill="${p.ink}">${e(i.companyName)}</text>` : ""}`) } }
/** Adın iki harfi, dev ve ince; ışık harfin içinden geçer */
function letter(i, w, h) {
  const p = pal(i.palette), t = `${i.first[0] ?? ""}${i.last[0] ?? ""}`.toLocaleLowerCase("tr")
  return { w, h, type: PNG, svg: svg(w, h, `<text x="${-h * 0.05}" y="${h * 0.735}" font-size="${h * 1.02}" font-weight="230" letter-spacing="${-h * 0.075}" fill="url(#g)">${e(t)}</text>`, `<linearGradient id="g" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${w}" y2="${h}"><stop offset=".12" stop-color="${p.accent}"/><stop offset=".55" stop-color="${ok(p.accent, p.second, 0.45)}"/><stop offset="1" stop-color="${p.second}"/></linearGradient>`) }
}
/** Fısıltının küresi */
const bead = (i, s) => { const p = pal(i.palette); return { w: s, h: s, type: PNG, svg: svg(s, s, `<circle cx="${s / 2}" cy="${s / 2}" r="${s / 2}" fill="url(#g)"/>`, `<radialGradient id="g" cx=".34" cy=".3" r=".85"><stop offset="0" stop-color="${ok(p.accent, "#ffffff", 0.55)}"/><stop offset=".45" stop-color="${p.accent}"/><stop offset="1" stop-color="${ok(p.accent, p.ink, 0.55)}"/></radialGradient>`) } }

/** İmzanın çizdiği görseller, addan parçaya */
const SET = {
  cizgi: (i, f) => (f ? { mark: axis(i, 132) } : { mark: axis(i, 26) }), kunye: (i, f) => ({ mark: mark(i, f ? 34 : 18) }), muhur: (i, f) => ({ mark: stamp(i, f ? 138 : 46, f ? ((30 + (i.hidden.includes("role") ? 0 : 33 + (roleText(i).length > 54 ? 21 : 0))) * 140) / 138 : 0) }),
  portre: (i, f) => ({ photo: eclipse(i, f ? 128 : 46), mark: mark(i, 18) }), pasaport: (i, f) => ({ photo: f ? passport(i, 108, 136) : passport(i, 36, 44), mark: mark(i, 22) }),
  ters: (i, f) => ({ mark: tile(i, f ? 124 : 44, f ? tall(i) : 44) }), afis: (i, f) => ({ strip: f ? strip(i, 600, 120) : strip(i, 320, 10, false) }),
  fisilti: (i) => ({ mark: bead(i, 10) }), manset: (i) => ({ mark: mark(i, 18) }), harf: (i, f) => ({ mark: letter(i, f ? 152 : 58, f ? 132 : 48) }),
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
    for (const q of [0.72, 0.6, 0.48]) { out = c.toDataURL(JPG, q); if (out.length < 54 * 1024) return out }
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
