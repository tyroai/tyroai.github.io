// Dijital kartın adresi. Sunucu yok: kayıttan farklı alanlar adresin # sonrasında taşınır, karekod başka telefonda da doğru açılır.
import { ME } from "@tyro/world"
import { SET } from "./sets.js"
import { bySlug, seedOf } from "./world.js"
import { contentOf, dress, identity } from "./select.js"

export const HOME = "https://tyroai.github.io/tyrosign/"
const SENT = ["name", "role", "roleEn", "companyId", "officeId", "mail", "phone", "linkedin", "palette", "card", "art", "seed"]
const pack = (o) => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(o)))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")
const unpack = (s) => { try { return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0)))) } catch { return {} } }
/** Paylaşılan adres (karekod bunu taşır) */
export function cardUrl(id = ME.id) {
  const z = seedOf(id), now = contentOf(id), own = identity(id).own, d = {}
  for (const k of SENT) { const base = k in z.fields ? z.fields[k] : z.design[k], v = k in z.fields ? now[k] : own[k]; if (v !== base && v != null) d[k] = v }
  return `${HOME}${SET === "ana" ? "" : `?set=${SET}`}#/kart/${z.slug}${Object.keys(d).length ? `?v=${pack(d)}` : ""}`
}
/** Uygulama içindeki yol */
export const cardPath = (id = ME.id) => `kart/${seedOf(id).slug}`
/** Adresten kimlik: kısa ad ya da kimlik + ?v= farkları. Tanınmayan kişi → null */
export function identityFromLink(who, v) {
  const id = bySlug.get(who) ?? (seedOf(who).id === who ? who : null)
  if (!id) return null
  const i = identity(id), d = v ? Object.fromEntries(Object.entries(unpack(v)).filter(([k, x]) => SENT.includes(k) && typeof x === "string" && x.length < 120)) : null
  return d ? dress(i, d) : i
}
