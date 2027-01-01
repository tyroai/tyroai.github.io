// Kişinin yüzü her uygulamada aynı: bilinen kişilerin fotoğrafı, ötekilere addan üretilen portre.
// Fotoğraflar stok portredir, kişilerle ilgisi yoktur (assets/people/CREDITS.md).
import ayseDemir from "../assets/people/ayse-demir.jpg"
import barisTaskin from "../assets/people/baris-taskin.jpg"
import canYildiz from "../assets/people/can-yildiz.jpg"
import denizArslan from "../assets/people/deniz-arslan.jpg"
import deryaCelik from "../assets/people/derya-celik.jpg"
import elifKaya from "../assets/people/elif-kaya.jpg"
import emreSahin from "../assets/people/emre-sahin.jpg"
import gizemTunc from "../assets/people/gizem-tunc.jpg"
import halukErim from "../assets/people/haluk-erim.jpg"
import kaanOzdemir from "../assets/people/kaan-ozdemir.jpg"
import melisSaricam from "../assets/people/melis-saricam.jpg"
import mertAksoy from "../assets/people/mert-aksoy.jpg"
import onurPolat from "../assets/people/onur-polat.jpg"
import pelinKocabas from "../assets/people/pelin-kocabas.jpg"
import selinAydin from "../assets/people/selin-aydin.jpg"
import tunaErdogan from "../assets/people/tuna-erdogan.jpg"
import zeynepAcar from "../assets/people/zeynep-acar.jpg"
import { PEOPLE } from "./people.js"
import { drawPortrait } from "./portrait.js"

export { drawPortrait }
const PHOTOS = { "ayse-demir": ayseDemir, "baris-taskin": barisTaskin, "can-yildiz": canYildiz, "deniz-arslan": denizArslan, "derya-celik": deryaCelik, "elif-kaya": elifKaya, "emre-sahin": emreSahin, "gizem-tunc": gizemTunc, "haluk-erim": halukErim, "kaan-ozdemir": kaanOzdemir, "melis-saricam": melisSaricam, "mert-aksoy": mertAksoy, "onur-polat": onurPolat, "pelin-kocabas": pelinKocabas, "selin-aydin": selinAydin, "tuna-erdogan": tunaErdogan, "zeynep-acar": zeynepAcar }
const slug = (s) => String(s ?? "").toLocaleLowerCase("tr").replace(/ç/g, "c").replace(/ğ/g, "g").replace(/ı/g, "i").replace(/ö/g, "o").replace(/ş/g, "s").replace(/ü/g, "u").replace(/\s+/g, "-")
const ROSTER = new Map(PEOPLE.map((p) => [p.name, p]))

/** Fotoğrafı olan kişinin fotoğrafı, yoksa `undefined` */
export const photoOf = (name) => ROSTER.get(name)?.photo ?? PHOTOS[slug(name)]
const drawn = new Map()
/** Kadrodaki kişinin yüzü; kadroda olmayan ad (bayi, müşteri) için `null`, çağıran baş harfleri gösterir. */
export function faceOf(name) {
  const photo = photoOf(name)
  if (photo || !ROSTER.has(name)) return photo ?? null
  if (!drawn.has(name)) drawn.set(name, `data:image/svg+xml;charset=utf-8,${encodeURIComponent(drawPortrait({ name }, 96))}`)
  return drawn.get(name)
}
