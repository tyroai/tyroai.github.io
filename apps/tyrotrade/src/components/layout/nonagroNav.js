import ChartLineData01Icon from "@hugeicons/core-free-icons/ChartLineData01Icon"
import Coins02Icon from "@hugeicons/core-free-icons/Coins02Icon"
import CompassIcon from "@hugeicons/core-free-icons/CompassIcon"
import { NONAGRO_PAGES } from "@/nonagro/routes"

/**
 * tyroEnergy kenar çubuğu: Overview, Vessel Ops ve Sabit Giderler, Trade'dekiyle aynı sıra, grup adı
 * ve simgelerle. `permissionId`: menü satırının görünmesini belirleyen rota (yoksa satırın kendi
 * kimliği). Sabit Giderler'e bölüm izni yeter; Overview ayrıca E.M Bakış iznini ister.
 */
const ITEMS = {
  "nonagro-overview": { icon: ChartLineData01Icon },
  "nonagro-vessels": { icon: CompassIcon },
  "nonagro-fixed-costs": { icon: Coins02Icon, permissionId: "nonagro-fixed-costs" },
}

const item = (page) => ({ id: page.id, labelKey: page.labelKey, ready: true, ...ITEMS[page.id] })

export const NONAGRO_NAV_GROUPS = [
  { group: "operations", labelKey: "nav.operations", items: NONAGRO_PAGES.map(item) },
]

/** Arama ve komut paleti satırları. */
export const NONAGRO_SEARCH_PAGES = NONAGRO_PAGES.map((p) => ({
  id: p.id,
  path: p.path,
  labelKey: p.labelKey,
  icon: ITEMS[p.id].icon,
}))
