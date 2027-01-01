import { usePageAccess } from "@/hooks/usePageAccess"
import { useLocale } from "@/hooks/useLocale"

const KINDS = ["meet", "focus", "task", "invite", "tyro"]

export function KindLegend() {
  const { t } = useLocale()
  const { tibot } = usePageAccess()
  const kinds = tibot ? [...KINDS, "ticket"] : KINDS
  return (
    <ul className="kd-legend" aria-label={t("kadran.legend")}>
      {kinds.map((k) => (
        <li key={k} data-kind={k}>
          {t(`kadran.kind.${k}`)}
        </li>
      ))}
    </ul>
  )
}
