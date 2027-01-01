// Telefonun alt çubuğu ailenin çubuğu: dört sayfa, ortada TYRO. Seçili sayfa adını gösterir; çubuğa sığmayan sayfalar
// üst şeritteki sayfa adından açılır. Ölçüler `.ty-bar` (packages/tyro-ui/src/shell.css), yeri `styles/family.css`.
import { HugeiconsIcon } from "@hugeicons/react"
import { canOpenRoute } from "@/access"
import { useAccess } from "@/hooks/useAccess"
import { useLocale } from "@/hooks/useLocale"
import { navOperations, navWorkspace } from "./navItems"
import { NONAGRO_NAV_GROUPS } from "./nonagroNav"
import { TyroSeat } from "./TyroSeat"

/** Açık sayfanın sekmesine yeniden basınca sayfa başa kayar */
function scrollPageToTop() {
  const main = document.getElementById("main-content")
  if (!main) return
  const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches
  for (const el of [main, ...main.querySelectorAll("*")]) if (el.scrollTop > 0) el.scrollTo({ top: 0, behavior: smooth ? "smooth" : "auto" })
}

export function MobileTabBar({ app = "trade", activeId, onSelect }) {
  const { t } = useLocale()
  const access = useAccess()
  const pages =
    app === "nonagro"
      ? NONAGRO_NAV_GROUPS.flatMap((g) => g.items).filter((i) => canOpenRoute(access, i.permissionId ?? i.id))
      : [...navWorkspace.filter((i) => i.id === "dashboard"), ...navOperations.filter((i) => canOpenRoute(access, i.id))]
  const tabs = pages.slice(0, 4)
  const half = Math.ceil(tabs.length / 2)
  const tab = (item) => {
    const active = item.id === activeId
    const label = t(`tabbar.${item.id}`, t(item.labelKey))
    return (
      <button key={item.id} type="button" aria-current={active ? "page" : undefined} aria-label={label} onClick={() => (active ? scrollPageToTop() : onSelect?.(item.id))}>
        <HugeiconsIcon icon={item.icon} size={21} strokeWidth={1.6} aria-hidden="true" />
        <span aria-hidden="true">{label}</span>
      </button>
    )
  }
  return (
    <nav aria-label={t("tabbar.aria")} data-slot="mobile-tab-bar" className="fam-dock">
      <div className="ty ty-bar">
        {tabs.slice(0, half).map(tab)}
        <TyroSeat size={44} label={t("nav.chat")} onClick={() => onSelect?.("chat")} />
        {tabs.slice(half).map(tab)}
      </div>
    </nav>
  )
}
