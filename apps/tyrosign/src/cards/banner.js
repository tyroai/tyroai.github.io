// İmza afişi 600×150: üç kurulum (sol · orta · serit) × palet × sanat.
import { artUrl } from "../art/draw.js"
import { pal } from "../brand/palettes.js"
import { e, F, fit, width, wrap } from "./kit.js"

export const LAYOUTS = [{ id: "sol", label: "Soldan" }, { id: "orta", label: "Ortada" }, { id: "serit", label: "Şerit" }]
/** Aynı afiş hep aynı metni versin: kimlikler içerikten türer, çevrilen görsel önbellekten gelir */
const mint = (s) => { let a = 7; for (let k = 0; k < s.length; k++) a = (Math.imul(a, 31) + s.charCodeAt(k)) >>> 0; return `a${a.toString(36)}` }
/** Kampanya → SVG metni (w×h = 600×150 kutu; başka ölçü verilirse ölçeklenir). dark: koyu karşılık */
export function bannerSvg(c, { w = 600, h = 150, lang = "tr", dark = false } = {}) {
  const p = pal(c.palette, dark), en = lang === "en", title = en ? c.titleEn || c.title : c.title, cta = en ? c.ctaEn || c.cta : c.cta, k = mint([c.palette, c.art, c.seed, c.layout, title, lang, dark].join())
  const eser = (W, H, quiet) => artUrl({ kind: c.art, seed: c.seed, palette: c.palette, w: W, h: H, dark, quiet })
  const t = (x, y, s, size, fill, o = "") => `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" ${o}>${e(s)}</text>`
  const pill = (x, y, s, bg, ink, mid) => { const W = width(s, 13.5) + 42, X = mid ? x - W / 2 : x; return s ? `<rect x="${X}" y="${y}" width="${W}" height="29" rx="14.5" fill="${bg}"/>${t(X + 15, y + 19.2, s, 13.5, ink, 'font-weight="600"')}<path d="M${X + W - 20} ${y + 10}l4.6 4.6-4.6 4.6" fill="none" stroke="${ink}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>` : "" }
  const LAY = {
    sol() { const l = wrap(title, 29, 290), s = Math.min(...l.map((x) => fit(x, l.length > 1 ? 26 : 29, 300, -0.03))), y = l.length > 1 ? 48 : cta ? 66 : 84; return `<image href="${eser(1200, 300, { x: 0, y: 0, w: 0.46, h: 1 })}" width="600" height="150"/>${l.map((x, n) => t(30, y + n * s * 1.12, x, s, p.ink, `font-weight="600" letter-spacing="${-s * 0.03}"`)).join("")}${pill(30, l.length > 1 ? 97 : 86, cta, p.accent, p.onAccent)}` },
    orta() { const s = fit(title, 24, 330, -0.02), W = Math.max(300, width(title, s) + 84); return `<defs><filter id="${k}f" x="-20%" y="-30%" width="140%" height="180%"><feDropShadow dx="2" dy="7" stdDeviation="8" flood-color="${dark ? "#000" : p.ink}" flood-opacity=".42"/></filter></defs><image href="${eser(1200, 300)}" width="600" height="150"/><rect x="${300 - W / 2}" y="24" width="${W}" height="102" rx="51" fill="${p.ground}" filter="url(#${k}f)"/>${t(300, cta ? 67 : 83, title, s, p.ink, `font-weight="600" text-anchor="middle" letter-spacing="${-s * 0.025}"`)}${pill(300, 80, cta, p.accent, p.onAccent, true)}` },
    serit() { const l = wrap(title, 32, 330), s = Math.min(...l.map((x) => fit(x, l.length > 1 ? 27 : 32, 340, -0.03))), y = l.length > 1 ? 48 : cta ? 66 : 86; return `<defs><clipPath id="${k}c"><circle cx="506" cy="75" r="118"/></clipPath><radialGradient id="${k}g" cx=".34" cy=".3" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".34"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="${p.dark ? "#000" : p.ink}" stop-opacity=".5"/></radialGradient></defs><rect width="600" height="150" fill="${p.accent}"/><g clip-path="url(#${k}c)"><image href="${eser(600, 600)}" x="388" y="-43" width="236" height="236"/></g><circle cx="506" cy="75" r="118" fill="url(#${k}g)"/>${l.map((x, n) => t(30, y + n * s * 1.12, x, s, p.onAccent, `font-weight="600" letter-spacing="${-s * 0.03}"`)).join("")}${pill(30, l.length > 1 ? 97 : 86, cta, p.onAccent, p.onAccent === "#ffffff" ? p.accent : "#ffffff")}` },
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 600 150" ${F}>${(LAY[c.layout] ?? LAY.sol)()}</svg>`
}
