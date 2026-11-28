import { useLocale } from "@/hooks/useLocale"

const KINDS = ["meet", "focus", "task", "invite", "tyro"]

/** Kartın sağ üstünde türlerin küçük açıklaması (kadrandaki renklerin anlamı). */
export function KindLegend() {
  const { t } = useLocale()
  return (
    <ul className="kd-legend" aria-label={t("kadran.legend")}>
      {KINDS.map((k) => (
        <li key={k} data-kind={k}>
          {t(`kadran.kind.${k}`)}
        </li>
      ))}
    </ul>
  )
}
