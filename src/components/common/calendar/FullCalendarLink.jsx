import { Link, useLocation } from "react-router-dom"
import { PanelFooterAction } from "@/components/common/PanelFooterAction"
import { Separator } from "@/components/ui/separator"
import { useLocale } from "@/hooks/useLocale"
import { usePageAccess } from "@/hooks/usePageAccess"

/**
 * Header takvim panelinin dibindeki "Planlama'da aç": `/plan` sayfasına götürür ve paneli kapatır
 * (`onNavigate`). Yalnız sayfayı açabilen kişide ve sayfanın dışındayken çizilir: kapıyı
 * `lib/pageAccess.js` verir, panel her sayfada bağlı ama kendine bağlantı anlamsız.
 */
export function FullCalendarLink({ onNavigate }) {
  const { t } = useLocale()
  const access = usePageAccess()
  const { pathname } = useLocation()
  if (!access.plan || pathname === "/plan") return null
  return (
    <>
      <Separator className="shrink-0" />
      <PanelFooterAction as={Link} to="/plan" onClick={onNavigate}>
        {t("calendar.fullCalendar")}
      </PanelFooterAction>
    </>
  )
}
