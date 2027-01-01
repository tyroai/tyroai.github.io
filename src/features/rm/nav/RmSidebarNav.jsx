import { useNavigate, useSearchParams } from "react-router-dom"
import { SectionGroup, SectionRow, SectionSwitch } from "@/components/layout/SectionNav"
import { useSidebar } from "@/components/ui/sidebar"
import { useRmAccess } from "../data/useRmAccess"
import { useRmText } from "../data/useRmText"
import { lastView, RM_GROUPS, RM_VIEWS, rmHref, viewOf } from "../shell/views"

/**
 * Bölümdeyken sol menü: en üstte "tyroAI'ye geç" hapı, altında tyroProject'in sayfaları (gruplu).
 */
export default function RmSidebarNav() {
  const { rt } = useRmText()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const { isMobile, setOpenMobile } = useSidebar()
  const { state, edit } = useRmAccess()
  const granted = state === "granted"
  const current =
    viewOf(params.get("view"), edit)?.key ??
    (edit ? viewOf(lastView(), edit)?.key : null) ??
    "genel"
  const views = RM_VIEWS.filter((v) => granted && (!v.editorOnly || edit))
  const open = (key) => {
    navigate(rmHref(key))
    if (isMobile) setOpenMobile(false)
  }

  return (
    <>
      <SectionSwitch label={rt("rm.nav.switch")} />
      {/* Hap kendi grubunda (TYRO'daki gibi): gruplar ondan ayrı başlar. */}
      {RM_GROUPS.map((g) => {
        const items = views.filter((v) => v.group === g.key)
        if (!items.length) return null
        return (
          <SectionGroup key={g.key} label={g.label && rt(g.label)}>
            {items.map((v) => (
              <SectionRow
                key={v.key}
                icon={v.icon}
                label={rt(v.label)}
                active={current === v.key}
                onClick={() => open(v.key)}
              />
            ))}
          </SectionGroup>
        )
      })}
    </>
  )
}
