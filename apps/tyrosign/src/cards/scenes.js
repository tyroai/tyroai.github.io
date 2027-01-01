// Sosyal yüzeyler ve yaka kartı: eser bir küreye sarılır ya da yazının karşı kıyısında durur.
import { ok } from "../art/util.js"
import { art, ball, code, face, fit, mark, text, wrap } from "./kit.js"

export const SCENES = {
  // Kapak: sol altta profil fotoğrafı durur; yazı onun sağında, eser yazının karşısında
  cover(i, p, role, o) {
    const t = o.title ?? i.companyName, l = wrap(t, 74, 385), s = Math.min(...l.map((x) => fit(x, l.length > 1 ? 58 : 74, 430, -0.03))), y = l.length > 1 ? 176 : 206
    return `${art(i, 1584, 396, 0, 0, 1584, 396, o.dark, { x: 0, y: 0, w: 0.46, h: 1 })}${mark(i, 400, l.length > 1 ? 58 : 82, 50, p.accent)}${l.map((x, k) => text(397, y + k * s * 1.04, x, s, p.ink, { weight: 580, track: -0.032 })).join("")}${text(400, y + (l.length - 1) * s * 1.04 + 50, o.sub ?? role, fit(o.sub ?? role, 27, 440), p.accentInk)}`
  },
  // Gönderi: kürenin üstünde eser, altında iri ad
  post(i, p, role, o) {
    const t = o.title ?? i.name, l = wrap(t, 128, 1030), s = Math.min(...l.map((x) => fit(x, l.length > 1 ? 112 : 128, 1030, -0.035))), y = 1010 - (l.length - 1) * s
    return `<defs><radialGradient id="b" cx=".2" cy=".1" r="1.1"><stop offset="0" stop-color="${ok(p.ground, "#ffffff", p.dark ? 0.06 : 0.6)}"/><stop offset=".6" stop-color="${p.ground}"/><stop offset="1" stop-color="${p.tint}"/></radialGradient></defs><rect width="1200" height="1200" fill="url(#b)"/>${ball(i, p, 720, l.length > 1 ? 400 : 440, l.length > 1 ? 350 : 400, { px: 1000, dark: o.dark })}${mark(i, 84, 84, 96, p.accent)}${l.map((x, k) => text(80, y + k * s, x, s, p.ink, { weight: 600, track: -0.038 })).join("")}${text(86, 1092, o.sub ?? role, fit(o.sub ?? role, 44, 1020), p.accentInk)}`
  },
  // Toplantı: ışık alan bir duvar; eser sağda asılı küre, ad sol üstte, orta kişiye boş
  background(i, p, role, o) {
    const t = o.title ?? i.name
    return `<defs><radialGradient id="b" cx=".16" cy=".02" r="1.15"><stop offset="0" stop-color="${ok(p.ground, "#ffffff", p.dark ? 0.1 : 0.7)}"/><stop offset=".45" stop-color="${p.ground}"/><stop offset="1" stop-color="${ok(p.tint, p.dark ? "#000000" : p.ink, p.dark ? 0.3 : 0.1)}"/></radialGradient><linearGradient id="w" x2="1"><stop offset="0" stop-color="#fff" stop-opacity="${p.dark ? 0.05 : 0.5}"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient><filter id="f" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="16"/></filter></defs><rect width="1920" height="1080" fill="url(#b)"/><g filter="url(#f)"><path d="M-40 -60H420L1220 1140H560Z" fill="url(#w)"/><path d="M500 -60H640L1440 1140H1270Z" fill="url(#w)"/></g>${ball(i, p, 1530, 440, 330, { px: 900, dark: o.dark, shadow: 0.26 })}${mark(i, 100, 100, 84, p.accent)}${text(212, 138, t, fit(t, 44, 420, -0.02), p.ink, { weight: 600, track: -0.025 })}${text(213, 178, o.sub ?? role, fit(o.sub ?? role, 25, 420), p.accentInk)}`
  },
  // Avatar: dairede kırpılınca vurgu, portrenin arkasından hilal gibi çıkar
  avatar: (i, p, role, o) => `<defs><linearGradient id="g" x2="1" y2="1"><stop offset=".3" stop-color="${p.second}"/><stop offset=".84" stop-color="${p.accent}"/></linearGradient><clipPath id="c"><circle cx="366" cy="366" r="362"/></clipPath></defs><rect width="800" height="800" fill="url(#g)"/><g clip-path="url(#c)">${face(i, 4, 4, 724, "", 800, o.dark)}</g>`,
  // Yaka: üstte eser, kenarında portre; ad uzaktan okunur
  badge(i, p, role, o) {
    const s = Math.min(fit(i.first, 8.6, 41, -0.03), fit(i.last, 8.6, 41, -0.03)), r = wrap(role, 2.5, 26), ink = p.dark ? "#000000" : p.ink
    return `<defs><clipPath id="c"><circle cx="19.4" cy="33" r="13.2"/></clipPath><linearGradient id="g" x2="1" y2="1"><stop offset=".3" stop-color="${p.second}"/><stop offset=".85" stop-color="${p.accent}"/></linearGradient><linearGradient id="h" x2="0" y2="1"><stop offset="0" stop-color="${ink}" stop-opacity=".3"/><stop offset="1" stop-color="${ink}" stop-opacity="0"/></linearGradient></defs><rect x="-3" y="-3" width="60" height="92" fill="${p.ground}"/>${art(i, 480, 296, -3, -3, 60, 37, o.dark)}<rect x="-3" y="34" width="60" height="1.6" fill="url(#h)" opacity=".5"/><circle cx="20.4" cy="34" r="15.6" fill="${p.ground}"/><circle cx="20.4" cy="34" r="14.4" fill="url(#g)"/>${face(i, 6.2, 19.8, 26.4, 'clip-path="url(#c)"')}${text(6, 58.4, i.first, s, p.ink, { weight: 620, track: -0.035 })}${text(6, 58.4 + s * 0.95, i.last, s, p.ink, { weight: 290, track: -0.03 })}${r.map((x, k) => text(6.2, 71.6 + k * 3.1, x, fit(x, 2.5, 27), p.accentInk)).join("")}${mark(i, 6, 76.2, 5, p.accent)}${text(12.4, 79.6, i.companyName, fit(i.companyName, 2.3, 21), p.ink, { weight: 560 })}${code(i, o.url, 35, 67.6, 13.6)}`
  },
}
