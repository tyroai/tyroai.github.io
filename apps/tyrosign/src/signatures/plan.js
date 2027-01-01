// İmzaların ölçüsü: hangi bilgi yan yana sığar, hangisi adres yazmadan ikon düğmesi olur.
import { width } from "../cards/kit.js"

/** Sistem yazısının eni (Onest'ten biraz dar; pay bırakılmış) */
export const wide = (s, size) => width(s, size) * 0.94
/** Kısa bilgiler yan yana, uzun olan ve adres tek başına: [[a, b], [c]] */
export const pairs = (l, max, size = 12) => { const out = [], ok = (r) => r && r.part !== "address" && wide(r.text, size) <= max; for (let k = 0; k < l.length; k++) { if (ok(l[k]) && ok(l[k + 1])) { out.push([l[k], l[k + 1]]); k++ } else out.push([l[k]]) } return out }
const HEAD = ["role", "company"]
export const split = (rows) => [rows.filter((r) => HEAD.includes(r.part)), rows.filter((r) => !HEAD.includes(r.part))]
/** Karekod: solda bilgi, sağda telefonun okuyacağı kare */
export function codePlan(i, rows) {
  const code = !i.hidden.includes("qr"), [who, how] = split(rows), text = code ? 392 : 452, col = text / 2, list = pairs(how, col - 14)
  return { w: code ? 600 : 500, code, size: 128, text, col, list, who }
}
/** İkon düğmesi olabilen bilgiler. Adresi yazılmaz, düğmenin arkasındadır */
const KNOB = ["web", "linkedin"]
/** Satırları ayır: [yazılanlar, düğmeler] */
export const knobsOf = (how) => [how.filter((r) => !KNOB.includes(r.part)), how.filter((r) => KNOB.includes(r.part))]
