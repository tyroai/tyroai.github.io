// Her yüzey tek kapıdan: surfaceSvg(kimlik, yüzey, seçenek) → bağımsız SVG metni. Kartlar faces.js, sosyal yüzeyler ve yaka scenes.js.
import { pal } from "../brand/palettes.js"
import { FACES } from "./faces.js"
import { F } from "./kit.js"
import { SCENES } from "./scenes.js"

export const CARDS = [["ufuk", "Ufuk"], ["kolofon", "Kolofon"], ["damga", "Damga"], ["pencere", "Pencere"], ["dikey", "Dikey"], ["perde", "Perde"]].map(([id, label]) => ({ id, label }))
export const PAPERS = [{ id: "mat", label: "Mat" }, { id: "kabartma", label: "Kabartma" }, { id: "yaldiz", label: "Yaldız" }]
/** Yazının gelmeyeceği yerler (0..1): kapakta profil fotoğrafı, toplantıda kişinin kendisi */
export const KEEP_OUT = { cover: [{ x: 0.02, y: 0.42, w: 0.2, h: 0.58, label: "Profil fotoğrafı" }], background: [{ x: 0.3, y: 0.12, w: 0.4, h: 0.88, label: "Sen" }] }
const BOX = { "card-front": [85, 55], "card-back": [85, 55], cover: [1584, 396], post: [1200, 1200], background: [1920, 1080], avatar: [800, 800], badge: [54, 86] }
let serial = 0
/** Aynı sayfada yan yana duran SVG'lerin tanımları karışmasın: her çizimin kimlikleri kendine özgü */
const own = (body) => { const k = `s${(serial = (serial + 1) % 1e6)}`; return body.replace(/ id="([\w-]+)"/g, ` id="${k}$1"`).replace(/url\(#([\w-]+)\)/g, `url(#${k}$1)`).replace(/<textPath href="#([\w-]+)"/g, `<textPath href="#${k}$1"`) }
/**
 * surfaceId: "card-front" | "card-back" | "cover" | "post" | "background" | "avatar" | "badge"
 * o: { dark, bleed (karta 3 mm taşma ekler), url (karekodun adresi), title, sub, w, h } · kapak, gönderi, arka plan ve avatarda
 * identity.social[surfaceId] = { art, seed, palette, title, sub } kendiliğinden uygulanır
 */
export function surfaceSvg(i, surfaceId, o = {}) {
  const mine = i.social?.[surfaceId] ?? {}, x = { ...i, art: mine.art ?? i.art, seed: mine.seed ?? i.seed, palette: mine.palette ?? i.palette }, [w, h] = BOX[surfaceId], b = o.bleed ? 3 : 0, p = pal(x.palette, o.dark)
  const role = i.lang === "en" ? i.roleEn || i.role : i.role, opt = { ...o, title: o.title ?? (mine.title || undefined), sub: o.sub ?? (mine.sub || undefined) }, card = surfaceId.match(/^card-(front|back)$/)
  const body = card ? (FACES[x.card] ?? FACES.ufuk)[card[1]](x, p, opt) : SCENES[surfaceId](x, p, role, opt)
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${o.w ?? w + 2 * b}" height="${o.h ?? h + 2 * b}" viewBox="${-b} ${-b} ${w + 2 * b} ${h + 2 * b}" ${F}>${own(body)}</svg>`
}
/** Yüzeyin en:boy oranı */
export const ratioOf = (surfaceId) => BOX[surfaceId][0] / BOX[surfaceId][1]
