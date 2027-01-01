import { Segmented } from "@/cbot/ui"
import { useLocale } from "@/hooks/useLocale"

export function ViewToggle({ value, onChange, visual = "chart", extra = [] }) {
  const { t } = useLocale()
  const visualLabel = t(`cbot.view.${visual}`)
  return (
    <Segmented
      value={value}
      onChange={onChange}
      label={[t("cbot.view.table"), visualLabel, ...extra.map((v) => t(`cbot.view.${v}`))].join(" / ")}
      options={[
        { value: "table", label: t("cbot.view.table") },
        { value: "chart", label: visualLabel },
        ...extra.map((v) => ({ value: v, label: t(`cbot.view.${v}`) })),
      ]}
    />
  )
}
