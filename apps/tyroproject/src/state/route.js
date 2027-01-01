// Adresler: #/genel · #/projeler(/<proje>) · #/gorevler · #/ekip(/<kişi>) · #/taslar · #/butce · #/sunum. Süzgeç ve görünüm sorguda durur.
import { go } from "@tyro/ui/lib/hooks.js"
import { routeOf } from "@tyro/ui/lib/route.js"

export const HOME = "genel"
export const { setQuery, back, useSift, useTab } = routeOf(HOME, ["q", "konu", "durum", "proje", "kisi", "beceri", "birim", "asama", "donem", "gec"])
export const openProject = (id, sekme) => go(`projeler/${id}`, sekme ? { sekme } : undefined)
export const openPerson = (id, sekme) => go(`ekip/${id}`, sekme ? { sekme } : undefined)
/** Mercekler sorguda durur: tas, gorev, is (devir), denge. Açılınca geçmişe tek adım eklenir; geri tuşu da Esc de merceğin altındaki sayfaya döner */
const SHUT = { tas: null, gorev: null, is: null, denge: null }
export function openLens(q) {
  const over = /[?&](tas|gorev|is|denge)=/.test(window.location.hash), mark = over ? window.history.state : { mercek: 1 }
  setQuery({ ...SHUT, ...q }, { replace: over })
  if (mark) window.history.replaceState(mark, "")
}
export function closeLens() {
  const mark = window.history.state?.mercek
  setQuery(SHUT) // önce hemen kapanır, sonra açılırken eklenen adım geri alınır
  if (mark) window.history.back()
}
export const openStone = (id) => openLens({ tas: id })
export const openTask = (id) => openLens({ gorev: id })
/** Sayfadan ayrılıp kilometre taşının kendi yerine: liste, merceği açık (slayttan, görevden, TYRO'dan) */
export const goStone = (id) => go("taslar", { gorunum: "liste", tas: id })
/** Ekip'in Atamalar görünümü; kisi verilirse satırı açık gelir, proje verilirse yalnız onun işleri parlar */
export const openAssign = (q) => go("ekip", { gorunum: "tezgah", ...q })
