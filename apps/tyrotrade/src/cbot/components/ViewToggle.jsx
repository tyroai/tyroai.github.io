import { Segmented } from "@/cbot/ui"
import { useLocale } from "@/hooks/useLocale"

/** Grafik ↔ tablo anahtarı. `value`: "chart" | "table". */
export function ViewToggle({ value, onChange }) {
  const { t } = useLocale()
  return (
    <Segmented
      value={value}
      onChange={onChange}
      label={`${t("cbot.view.chart")} / ${t("cbot.view.table")}`}
      options={[
        { value: "chart", label: t("cbot.view.chart") },
        { value: "table", label: t("cbot.view.table") },
      ]}
    />
  )
}
