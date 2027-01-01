// Adresler: #/genel · #/projeler(/<proje>) · #/gorevler · #/ekip(/<kişi>) · #/taslar · #/butce · #/sunum. Süzgeç ve görünüm sorguda durur.
import { go } from "@tyro/ui/lib/hooks.js"
import { routeOf } from "@tyro/ui/lib/route.js"

export const HOME = "genel"
export const { setQuery, back, useSift, useTab } = routeOf(HOME, ["q", "konu", "durum", "proje", "kisi", "beceri", "birim", "asama", "donem", "gec"])
export const openProject = (id, sekme) => go(`projeler/${id}`, sekme ? { sekme } : undefined)
export const openPerson = (id, sekme) => go(`ekip/${id}`, sekme ? { sekme } : undefined)
export const openStone = (id) => go("taslar", { gorunum: "liste", sec: id })
/** Görevin ayrıntısı, açık sayfanın üstünde */
export const openTask = (id) => setQuery({ gorev: id }, { replace: false })
/** Ekip sayfasının Tezgâh görünümü; kisi ya da proje verilirse o parlar */
export const openLoom = (q) => go("ekip", { gorunum: "tezgah", ...q })
