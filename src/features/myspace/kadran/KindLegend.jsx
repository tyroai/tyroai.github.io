import { usePageAccess } from "@/hooks/usePageAccess"
import { useLocale } from "@/hooks/useLocale"

const KINDS = ["meet", "focus", "task", "invite", "tyro"]

/**
 * Kartın sağ üstünde türlerin küçük açıklaması (kadrandaki renklerin anlamı). Ticket kayıtları
 * yalnız Ticket kitlesinde Kadran'a gelir (`lib/tibotPolicy`): lejant da yalnız onlarda söyler.
 */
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
