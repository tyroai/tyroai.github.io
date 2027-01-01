// Altı kartvizit, ön ve arka (birim mm; 85×55, taşma alanı −3..88 × −3..58). Yazı kenardan en az 6 mm içeride.
import { ok } from "../art/util.js"
import { pal } from "../brand/palettes.js"
import { art, code, e, fit, lines, mark, reach, text, width } from "./kit.js"

const paper = (fill) => `<rect x="-3" y="-3" width="91" height="61" fill="${fill}"/>`
const full = (i, dark, quiet) => art(i, 1092, 732, -3, -3, 91, 61, dark, quiet)
const role = (i) => (i.hidden.includes("role") ? "" : i.lang === "en" ? i.roleEn || i.role : i.role)
/** Ad + unvan bloğu; uzun ad küçülür */
const who = (i, p, x, y, size, max, o = {}) => { const s = fit(i.name, size, max, -0.02); return text(x, y, i.name, s, o.ink ?? p.ink, { weight: o.weight ?? 560, track: -0.02 }) + text(x, y + size * 0.86, role(i), fit(role(i), 2.7, max), o.sub ?? p.accentInk) }
const split = (s, max, size) => { const w = String(s).split(/\s+/), out = [""]; for (const k of w) { const t = `${out[out.length - 1]} ${k}`.trim(); if (width(t, size) > max) out.push(k); else out[out.length - 1] = t } return out }

export const FACES = {
  // Ufuk: kürenin kenarında gün doğuyor; ad gökte, bilgi gecede
  ufuk: {
    front(i, p) {
      const dark = p.dark ? "#000000" : p.ink, on = p.dark ? p.ink : p.ground, cy = 121, r = 86, [a, ...b] = reach(i)
      return `<defs><radialGradient id="g" gradientUnits="userSpaceOnUse" cx="42.5" cy="${cy}" r="${r + 30}"><stop offset="${r / (r + 30)}" stop-color="${p.accent}"/><stop offset="${(r + 1.6) / (r + 30)}" stop-color="${ok(p.accent, p.tint, 0.16)}" stop-opacity=".9"/><stop offset="${(r + 5) / (r + 30)}" stop-color="${ok(p.accent, p.tint, 0.55)}" stop-opacity=".72"/><stop offset="${(r + 12) / (r + 30)}" stop-color="${p.tint}" stop-opacity=".7"/><stop offset="1" stop-color="${p.tint}" stop-opacity="0"/></radialGradient><radialGradient id="n" gradientUnits="userSpaceOnUse" cx="30" cy="34" r="46"><stop offset="0" stop-color="${ok(dark, p.accent, 0.46)}"/><stop offset=".42" stop-color="${ok(dark, p.accent, 0.1)}"/><stop offset="1" stop-color="${dark}"/></radialGradient><linearGradient id="r" x2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".36" stop-color="#fff" stop-opacity=".95"/><stop offset=".8" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>${paper(p.ground)}<circle cx="42.5" cy="${cy}" r="${r + 30}" fill="url(#g)"/><circle cx="42.5" cy="${cy}" r="${r}" fill="url(#n)"/><path d="M-3 ${cy - Math.sqrt(r * r - 45.5 ** 2)}A${r} ${r} 0 0 1 88 ${cy - Math.sqrt(r * r - 45.5 ** 2)}" fill="none" stroke="url(#r)" stroke-width=".34"/>${who(i, p, 7, 13.4, 5.9, 56)}${mark(i, 69.5, 7, 8.5, p.accent)}${text(42.5, 46.6, a, 2.5, on, { anchor: "middle", weight: 480 })}${text(42.5, 50.4, b.join("  ·  "), fit(b.join("  ·  "), 2.15, 66), ok(on, dark, 0.28), { anchor: "middle" })}`
    },
    back: (i, p, o) => `${full(i, o.dark)}${code(i, o.url, 57, 27, 22)}`,
  },
  // Kolofon: dört köşede dört cümle, ortada yalnız işaret; gerisi kâğıt
  kolofon: {
    front(i, p) {
      const [a, m, w] = reach(i), adr = i.hidden.includes("address") ? [w] : split(i.address, 34, 2.1)
      return `${paper(p.ground)}${text(7, 10.2, i.name, fit(i.name, 3.7, 40), p.ink, { weight: 600, track: -0.012 })}${text(7, 14.2, role(i), 2.2, p.muted)}${text(78, 9.8, i.companyName, 2.2, p.ink, { anchor: "end" })}${text(78, 13.2, w, 2.2, p.muted, { anchor: "end" })}${mark(i, 38.5, 23.5, 8, p.accent)}${lines([a, m], 7, 45.4, 3.4, 2.2, p.ink)}${adr.map((s, k) => text(78, 48.8 - (adr.length - 1 - k) * 3.4, s, 2.1, p.muted, { anchor: "end" })).join("")}`
    },
    back(i, p, o) { const q = pal(i.palette); return `${paper(o.dark ? p.tint : q.tint)}${text(7, 10, i.companyName, 2.2, o.dark ? p.ink : q.ink, { weight: 600 })}${text(78, 10, `No ${i.seal?.no ?? 1}`, 2.2, o.dark ? p.ink : q.ink, { anchor: "end" })}${o.url ? code(i, o.url, 29.5, 14.5, 26, { ground: q.tint, plate: !!o.dark }) : mark(i, 28.5, 13.5, 28, q.accent)}${text(42.5, 48.8, i.web, 2.2, o.dark ? p.ink : q.ink, { anchor: "middle" })}` },
  },
  // Damga: vurgu rengine kendi tonunda basılmış dev işaret
  damga: {
    front(i, p) {
      const deep = ok(p.accent, p.dark ? "#000000" : p.ink, 0.2), soft = ok(p.onAccent, p.accent, 0.2)
      return `${paper(p.accent)}${mark(i, 32, -11, 74, deep)}${text(7, 12.6, i.name, fit(i.name, 5.9, 62, -0.02), p.onAccent, { weight: 600, track: -0.02 })}${text(7, 17.4, role(i), 2.7, soft)}${lines(reach(i), 7, 41.8, 3.5, 2.3, p.onAccent, { weight: 440 })}`
    },
    back(i, p, o) {
      const t = `${i.companyName} · ${i.city} · No ${i.seal?.no ?? 1} · `
      return `${paper(p.ground)}<g transform="rotate(-10 25 27.5)"><circle cx="25" cy="27.5" r="17.6" fill="none" stroke="${p.accent}" stroke-width=".9"/><circle cx="25" cy="27.5" r="11.2" fill="none" stroke="${p.accent}" stroke-width=".35"/><path id="c" d="M12.1 27.5a12.9 12.9 0 1 1 25.8 0a12.9 12.9 0 1 1 -25.8 0" fill="none"/><text font-size="3.1" font-weight="620" fill="${p.accent}"><textPath href="#c" textLength="79.6" lengthAdjust="spacing">${e(t)}</textPath></text>${mark(i, 18, 20.5, 14, p.accent)}</g>${code(i, o.url, 51, 14.5, 26, { plate: !!o.dark })}`
    },
  },
  // Pencere: karttan geçen yuvarlak delik; önünde eser, arkasında aynı delikte karekod
  pencere: {
    front(i, p, o) {
      const ink = p.dark ? "#000000" : p.ink
      return `<defs><clipPath id="c"><circle cx="61" cy="27.5" r="22"/></clipPath><radialGradient id="i" cx=".54" cy=".56" r=".52"><stop offset=".8" stop-color="${ink}" stop-opacity="0"/><stop offset="1" stop-color="${ink}" stop-opacity=".62"/></radialGradient><linearGradient id="l" x2="1" y2="1"><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity=".9"/></linearGradient></defs>${paper(p.ground)}<g clip-path="url(#c)">${art(i, 760, 760, 38, 4.5, 46, 46, o.dark)}</g><circle cx="61" cy="27.5" r="22" fill="url(#i)"/><circle cx="61" cy="27.5" r="22.15" fill="none" stroke="url(#l)" stroke-width=".3"/>${mark(i, 7, 7, 7, p.accent)}${text(7, 28.6, i.first, fit(i.first, 6.6, 30, -0.02), p.ink, { weight: 600, track: -0.025 })}${text(7, 35.4, i.last, fit(i.last, 6.6, 31, -0.02), p.ink, { weight: 320, track: -0.02 })}${text(7, 39.8, role(i), fit(role(i), 2.4, 32), p.accentInk)}${lines(reach(i).slice(0, 2), 7, 45.6, 3.2, 2.05, p.muted)}`
    },
    back: (i, p, o) => `<defs><radialGradient id="i"><stop offset=".86" stop-color="${p.ink}" stop-opacity=".34"/><stop offset="1" stop-color="${p.ink}" stop-opacity="0"/></radialGradient></defs>${full(i, o.dark)}<circle cx="24.6" cy="28.4" r="25" fill="url(#i)"/><circle cx="24" cy="27.5" r="22" fill="${pal(i.palette).ground}"/>${o.url ? code(i, o.url, 9.5, 13, 29, { plate: false }) : mark(i, 12, 15.5, 24, p.accent)}`,
  },
  // Dikey: ad kartın bütün boyunu kaplar, aşağıdan yukarı okunur
  dikey: {
    front(i, p) {
      const a = Math.min(fit(i.first, 17, 48, -0.04), 17), b = Math.min(fit(i.last, 17, 48, -0.04), 17), s = Math.min(a, b)
      return `${paper(p.ground)}<rect x="-3" y="-3" width="45" height="61" fill="${p.accent}"/><g transform="translate(0 51.5) rotate(-90)">${text(0, 18, i.first, s, p.onAccent, { weight: 640, track: -0.045 })}${text(0, 18 + s * 0.96, i.last, s, p.onAccent, { weight: 270, track: -0.04 })}</g>${mark(i, 48.5, 6.6, 9, p.accent)}${text(48.5, 31.4, role(i), fit(role(i), 2.7, 30), p.accentInk, { weight: 520 })}${text(48.5, 35.2, i.companyName, 2.3, p.muted)}${lines(reach(i).slice(0, 3), 48.5, 41.8, 3.45, 2.12, p.ink)}`
    },
    back(i, p, o) {
      const [, ...r] = i.companyName.split(" "), t = r.join(" ")
      return `${paper(p.ground)}<rect x="43" y="-3" width="45" height="61" fill="${p.accent}"/><g transform="translate(0 51.5) rotate(-90)">${text(-0.6, 19, "TYRO", fit("TYRO", 20, 49, -0.045), p.accent, { weight: 640, track: -0.045 })}${text(0, 31.5, t, fit(t, 11.5, 48, -0.03), p.ink, { weight: 270, track: -0.03 })}</g>${o.url ? code(i, o.url, 53, 15, 25) : mark(i, 53, 15, 25, p.onAccent)}`
    },
  },
  // Perde: kumaş kıvrımları aralanır, ad görünür
  perde: {
    front(i, p) { return `${paper(p.ground)}${folds(p, -3, 43, 10, 1)}${text(48, 14, i.first, fit(i.first, 6.8, 31, -0.025), p.ink, { weight: 600, track: -0.025 })}${text(48, 21, i.last, fit(i.last, 6.8, 31, -0.02), p.ink, { weight: 320, track: -0.02 })}${text(48, 25.8, role(i), fit(role(i), 2.5, 31), p.accentInk)}${mark(i, 48, 33.4, 6, p.accent)}${lines(reach(i).slice(0, 2), 48, 45, 3.4, 2.1, p.ink)}` },
    back: (i, p, o) => `${paper(p.ground)}${folds(p, -3, 27, 7, 1)}${folds(p, 58, 88, 7, -1)}${o.url ? code(i, o.url, 30.5, 13, 24, { plate: !!o.dark }) : mark(i, 32.5, 14.5, 20, p.accent)}${text(42.5, 43, i.companyName, fit(i.companyName, 2.5, 26), p.ink, { anchor: "middle", weight: 560 })}${text(42.5, 46.8, i.web, fit(i.web, 2.1, 27), p.muted, { anchor: "middle" })}`,
  },
}
/** Kıvrımlar x0'dan x1'e: toplandığı yana doğru daralır; biri eşlik renginden. dir 1: sağa toplanır */
function folds(p, x0, x1, n, dir) {
  const ink = p.dark ? "#000000" : p.ink, w = Array.from({ length: n }, (_, k) => 1.5 - (k / (n - 1)) * 0.95 + (k % 3 === 1 ? 0.22 : 0)), sum = w.reduce((a, b) => a + b, 0), W = x1 - x0
  let x = dir > 0 ? x0 : x1, out = "", defs = ""
  const id = dir > 0 ? "p" : "q"
  ;[p.accent, p.second].forEach((c, k) => { const st = [[0, ok(c, ink, 0.52)], [0.14, ok(c, ink, 0.2)], [0.36, ok(c, "#ffffff", 0.24)], [0.56, c], [0.86, ok(c, ink, 0.3)], [1, ok(c, ink, 0.6)]]; defs += `<linearGradient id="${id}${k}" x2="1">${st.map(([o, v]) => `<stop offset="${o}" stop-color="${v}"/>`).join("")}</linearGradient>` })
  // kıvrımın kenarı aşağı inerken hafifçe açılır: kumaş asılı durur
  const sway = (k) => dir * (k / n) * 2.6 * (k % 2 ? 1 : 0.55)
  w.forEach((v, k) => { const s = (v / sum) * W, a = x, b = x + dir * s, q = (X, j) => `${X.toFixed(2)} -3C${(X - sway(j) * 0.3).toFixed(2)} 18 ${(X + sway(j) * 1.1).toFixed(2)} 36 ${(X + sway(j)).toFixed(2)} 58`, r = (X, j) => `${(X + sway(j)).toFixed(2)} 58C${(X + sway(j) * 1.1).toFixed(2)} 36 ${(X - sway(j) * 0.3).toFixed(2)} 18 ${X.toFixed(2)} -3`; out = `<path d="M${q(a, k)}L${r(b + dir * 0.08, k + 1)}Z" fill="url(#${id}${k === n - 3 ? 1 : 0})"/>${out}`; x = b })
  const edge = dir > 0 ? x1 : x0
  return `<defs>${defs}<linearGradient id="${id}s" x1="${dir > 0 ? 0 : 1}" x2="${dir > 0 ? 1 : 0}"><stop offset="0" stop-color="${ink}" stop-opacity=".42"/><stop offset="1" stop-color="${ink}" stop-opacity="0"/></linearGradient></defs><path d="M${edge - dir * 1} -3H${edge + dir * 4.4}C${edge + dir * 4.4} 20 ${edge + dir * 8} 36 ${edge + dir * 7.6} 58H${edge - dir}Z" fill="url(#${id}s)"/>${out}`
}
