import Compass01Icon from "@hugeicons/core-free-icons/Compass01Icon"
import CustomerSupportIcon from "@hugeicons/core-free-icons/CustomerSupportIcon"
import KeyboardIcon from "@hugeicons/core-free-icons/KeyboardIcon"
import { NavList } from "@/components/common/NavList"
import { useLocale } from "@/hooks/useLocale"
import { SHORTCUTS_ID, SUPPORT_ID, TOURS_ID, pageDomId } from "./helpContent"

export function HelpNav({ current, onSelect, pages, shortcuts }) {
  const { t } = useLocale()
  const groups = [
    {
      id: "pages",
      label: t("help.nav.pages"),
      items: pages.map((p) => ({
        id: pageDomId(p.id),
        icon: p.icon,
        label: t(`help.pages.${p.id}.title`),
      })),
    },
    {
      id: "more",
      items: [
        { id: TOURS_ID, icon: Compass01Icon, label: t("help.nav.tours") },
        shortcuts && { id: SHORTCUTS_ID, icon: KeyboardIcon, label: t("help.nav.shortcuts") },
        { id: SUPPORT_ID, icon: CustomerSupportIcon, label: t("help.nav.support") },
      ].filter(Boolean),
    },
  ]
  return (
    <NavList label={t("help.nav.aria")} groups={groups} current={current} onSelect={onSelect} />
  )
}
