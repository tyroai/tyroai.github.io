// Adresler: kitin ortak adres işleri, bu uygulamanın süzgeçleri ve kısa yolları.
import { go } from "@tyro/ui/lib/hooks.js"
import { routeOf } from "@tyro/ui/lib/route.js"

export const { setQuery, back, useSift, useTab } = routeOf("genel", ["q", "bolge", "il", "urun", "durum", "kademe", "satisci", "sektor", "boy", "bayi", "kaynak", "fatura", "tur", "asama", "gec", "gun", "plan", "ay", "eksik"])
/** Bayinin sayfası */
export const openDealer = (id, sekme) => go(`bayiler/${id}`, sekme ? { sekme } : undefined)
export const openCustomer = (id) => go(`musteriler/${id}`)
