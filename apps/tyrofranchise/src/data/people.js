// Müşteri ve cihaz kartlarının kurgusal alanları: şirket tipi, vergi dairesi, adres, yetkili, seri no. Yalnız istenince kurulur, hep aynı çıkar.
import { hash } from "@tyro/ui/lib/rng.js"
import { B, DEALERS, S } from "./world.js"
import { SET } from "./sets.js"
import { nameFor } from "./names.js"

const STREETS = ["Çınar", "Ihlamur", "Papatya", "Yıldız", "Gülistan", "Mimoza", "Akasya", "Zambak", "Kumsal", "Değirmen", "Pınar", "Leylak", "Söğüt", "Menekşe", "Fıstık", "Kiraz"]
const h = (k) => hash(`${SET.seed}${k}`)
/** { kind: "Tüzel"|"Gerçek kişi", tax, office, address, person, role, phone, mail } */
export function cardOf(b) {
  const d = DEALERS[B.dealer[b]], x = h(`kart:${b}`), firm = B.big[b] || x % 100 >= 58
  return {
    kind: firm ? "Tüzel" : "Gerçek kişi", tax: `•••••••${String(100 + (x % 900))}`, office: `${d.district} VD`, address: `${STREETS[(x >>> 5) % STREETS.length]} Sk. No ${1 + ((x >>> 9) % 88)}, ${d.district}, ${d.city}`,
    person: nameFor(`musteri:${b}`), role: B.big[b] ? "Satın alma" : firm ? "Ortak" : "Sahibi", phone: `+90 555 010 ${10 + ((x >>> 7) % 90)} ${String((x >>> 13) % 100).padStart(2, "0")}`, mail: `m${1000 + b}@posta.example`,
  }
}
export const LINKS = ["Kablolu", "Kablosuz"]
/** Cihaz isteyen aboneliğin cihazı: { serial, model, link } */
export function deviceOf(s) { const x = h(`cihaz:${s}`), m = x % 100 < 78 ? 0 : 1; return { serial: `TY${m ? "M" : "K"}${String(10000000 + ((x >>> 4) % 89999999)).slice(-8)}`, model: SET.models[m], m, link: LINKS[(x >>> 11) % 100 < 57 ? 0 : 1] } }
export const MODELS = SET.models
export const subsOf = (() => { let map = null; return (b) => { if (!map) { map = Array.from({ length: B.n }, () => []); for (let s = 0; s < S.n; s++) map[S.biz[s]].push(s) } return map[b] ?? [] } })()
