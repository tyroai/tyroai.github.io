// Kart imzalarının ölçüsü: metnin kaç satır tutacağı önceden hesaplanır, böylece görsel ile yazı aynı boyda biter.
import { width } from "../cards/kit.js"

/** Sistem yazısının eni (Onest'ten biraz dar; pay bırakılmış) */
const wide = (s, size) => width(s, size) * 0.94
/** Verilen ende kaç satır: sözcükleri sırayla dizer */
export function rowsOf(s, size, max) { let n = 1, w = 0; for (const k of String(s ?? "").split(" ")) { const x = wide(k, size), t = w ? w + size * 0.28 + x : x; if (w && t > max) { n++; w = x } else w = t } return n }
/** Kısa bilgiler yan yana, uzun olan ve adres tek başına: [[a, b], [c]] */
export const pairs = (l, max, size = 12) => { const out = [], ok = (r) => r && r.part !== "address" && wide(r.text, size) <= max; for (let k = 0; k < l.length; k++) { if (ok(l[k]) && ok(l[k + 1])) { out.push([l[k], l[k + 1]]); k++ } else out.push([l[k]]) } return out }
const HEAD = ["role", "company"]
export const split = (rows) => [rows.filter((r) => HEAD.includes(r.part)), rows.filter((r) => !HEAD.includes(r.part))]
const of = (rows, k) => rows.find((r) => r.part === k)

/** Kartvizit: solda boydan boya portre, sağda ad, çizgi, ikonlu bilgiler */
export function cardPlan(i, rows) {
  const on = (k) => !i.hidden.includes(k), [who, how] = split(rows), photo = on("photo"), text = photo ? 402 : 404, head = on("mark") ? text - 46 : text, col = photo ? 212 : 214, list = pairs(how, col - 34)
  const h = 20 + 27 * rowsOf(i.name, 22, head) + who.reduce((a, r) => a + (r.part === "role" ? 20 * rowsOf(r.text, 13, head) : 17 * rowsOf(r.text, 11, head)), 0) + (list.length ? 23 + list.reduce((a, l) => a + (l.length > 1 ? 20 : 20 * rowsOf(l[0].text, 12, text - 22)), 0) : 0) + 20
  return { w: photo ? 600 : 450, photo: 150, text, head, col, list, h: Math.max(photo ? 168 : 0, h) }
}
/** İki yüz: 294'lük iki kart; yazılı yüzün boyu görselli yüzü de belirler */
export function facePlan(i, rows) {
  const [who, how] = split(rows), text = 250, role = of(who, "role"), co = of(who, "company"), flat = how.filter((r) => r.part !== "address"), adr = of(how, "address")
  const h = 20 + 25 * rowsOf(i.name, 19, text) + (role ? 19 * rowsOf(role.text, 13, text) : 0) + (co ? 18 : 0) + 12 + flat.reduce((a, r) => a + 19 * rowsOf(r.text, 12, text), 0) + (adr ? 5 + 16 * rowsOf(adr.text, 11, text) : 0) + 19
  return { w: 294, text, role, co, flat, adr, h: Math.max(184, h) }
}
/** Karekod: solda bilgi, sağda telefonun okuyacağı kare */
export function codePlan(i, rows) {
  const code = !i.hidden.includes("qr"), [who, how] = split(rows), text = code ? 392 : 452, col = text / 2, list = pairs(how, col - 14)
  return { w: code ? 600 : 500, code, size: 128, text, col, list, who }
}
