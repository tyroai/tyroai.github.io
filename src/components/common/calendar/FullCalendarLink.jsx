import { Link, useLocation } from "react-router-dom"
import { PanelFooterAction } from "@/components/common/PanelFooterAction"
import { Separator } from "@/components/ui/separator"
import { useLocale } from "@/hooks/useLocale"
import { usePageAccess } from "@/hooks/usePageAccess"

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
