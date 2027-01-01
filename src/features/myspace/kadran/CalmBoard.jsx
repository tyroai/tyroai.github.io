import { HugeiconsIcon } from "@hugeicons/react"
import DashboardSquare01Icon from "@hugeicons/core-free-icons/DashboardSquare01Icon"
import { ActionButton } from "@/components/common/ActionButton"
import { useLocale } from "@/hooks/useLocale"

export function CalmBoard({ render, onReveal }) {
  const { t } = useLocale()
  return (
    <div className="kd-calm">
      {render("brief", "kd-calm-card")}
      <ActionButton tone="soft" size="toolbar" onClick={onReveal}>
        <HugeiconsIcon icon={DashboardSquare01Icon} className="size-4" strokeWidth={1.8} />
        {t("kadran.calm.showAll")}
      </ActionButton>
    </div>
  )
}
