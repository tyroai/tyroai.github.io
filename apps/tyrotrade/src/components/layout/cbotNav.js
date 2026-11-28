import { CBOT_GROUPS, CBOT_PAGES } from "@/cbot/routes"
import { pageIcon } from "@/cbot/icons"
import { NONAGRO_SEARCH_PAGES } from "./nonagroNav"

/**
 * Kenar çubuğu grupları: soruya göre (Genel Bakış · Arz ve Talep · Ticaret Akışı · Piyasa). Simgeler
 * tyroTrade'dekiyle aynı tek renk (seçili olan marka renginde): renk çeşitliliği yok. `tooltipKey`
 * daraltılmış kenar çubuğunda tek satır açıklama verir.
 */
export const CBOT_NAV_GROUPS = CBOT_GROUPS.map((g) => ({
  group: g.id,
  labelKey: g.labelKey,
  items: CBOT_PAGES.filter((p) => p.group === g.id).map((p) => ({
    id: p.id,
    labelKey: p.labelKey,
    tooltipKey: p.helpKey,
    icon: pageIcon(p.id),
    ready: true,
  })),
}))

/** Arama ve komut paleti satırları. */
export const CBOT_SEARCH_PAGES = CBOT_PAGES.map((p) => ({
  id: p.id,
  path: p.path,
  labelKey: p.labelKey,
  icon: pageIcon(p.id),
}))

/** CBOT içindeyken aramada kalan platform sayfaları (Trade sayfaları gizlenir). */
const SHARED_IDS = new Set(["profile", "whats-new", "help"])

/**
 * Uygulamaya göre arama listesi: CBOT ve tyroEnergy'da kendi sayfaları (+ ortak yüzey), Trade'de ek
 * olarak ikisinin sayfaları (yetkisiz kişi için çağıran süzer: `canOpenRoute`).
 */
export function searchPagesFor(app, basePages) {
  const shared = basePages.filter((p) => SHARED_IDS.has(p.id))
  if (app === "cbot") return [...CBOT_SEARCH_PAGES, ...shared]
  if (app === "nonagro") return [...NONAGRO_SEARCH_PAGES, ...shared]
  return [...basePages, ...CBOT_SEARCH_PAGES, ...NONAGRO_SEARCH_PAGES]
}
