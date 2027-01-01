import "@/lib/i18n/tibotReport"
import { useSearchParams } from "react-router-dom"
import Bookmark02Icon from "@hugeicons/core-free-icons/Bookmark02Icon"
import { SectionGroup, SectionRow, SectionSwitch } from "@/components/layout/SectionNav"
import { useSidebar } from "@/components/ui/sidebar"
import { useLocale } from "@/hooks/useLocale"
import { useSectionAccess } from "@/hooks/useSectionAccess"
import { openView } from "../lib/views"
import { APP, GROUPS, tabOf, TAB_NAMES } from "../sections"
import { useSavedViews } from "../useSavedViews"

/** tyroTicket'ta sol menü: "tyro'ya geç", raporun bölümleri ve kişinin kayıtlı görünümleri. */
export default function TibotSidebarNav() {
  const { t } = useLocale()
  const [params, setParams] = useSearchParams()
  const { isMobile, setOpenMobile } = useSidebar()
  const { views, active } = useSavedViews()
  const granted = useSectionAccess(APP).state === "granted"
  const current = tabOf(params)
  const leave = () => isMobile && setOpenMobile(false)
  // Dönem ve filtre adreste kalır: bölüm değişince görünüm bozulmaz.
  const goTo = (name) => {
    const next = new URLSearchParams(params)
    if (name === TAB_NAMES[0]) next.delete("tab")
    else next.set("tab", name)
    if (name !== current) setParams(next)
    leave()
  }
  const show = (view) => {
    if (!openView(view.query)) {
      const next = new URLSearchParams(view.query)
      if (params.has("tab")) next.set("tab", params.get("tab"))
      setParams(next)
    }
    leave()
  }
  return (
    <>
      <SectionSwitch label={t("tibotReport.nav.switch")} />
      {granted &&
        GROUPS.map(({ key, tabs }) => (
          <SectionGroup key={key} label={t(`tibotReport.nav.${key}`)}>
            {tabs.map(([name, icon]) => (
              <SectionRow
                key={name}
                icon={icon}
                label={t(`tibotReport.tab.${name}`)}
                active={name === current}
                onClick={() => goTo(name)}
              />
            ))}
          </SectionGroup>
        ))}
      {granted && views.length > 0 && (
        <SectionGroup label={t("tibotReport.views")}>
          {views.map((view) => (
            <SectionRow
              key={view.id}
              icon={Bookmark02Icon}
              label={view.name}
              pressed={view === active}
              onClick={() => show(view)}
            />
          ))}
        </SectionGroup>
      )}
    </>
  )
}
