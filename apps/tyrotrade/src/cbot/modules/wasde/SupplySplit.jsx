import { Overall } from "@/cbot/ui"
import { useLocale } from "@/hooks/useLocale"
import { supplyParts } from "./supplyParts"


export function SupplySplit({ entries, period, i, fmt, region, world }) {
  const { t } = useLocale()
  const split = supplyParts(entries, period, i, { world })
  if (!split) return null
  const show = (v) => `${fmt.num(v, split.decimals)} ${fmt.unit(split.unit)}`
  return (
    <Overall
      title={t("cbot.insight.wasde.title")}
      subtitle={t("cbot.insight.wasde.subtitle", { period, region })}
      total={fmt.num(split.total, split.decimals)}
      unit={fmt.unit(split.unit)}
      segments={split.parts.map(({ key, value }) => ({ key, label: t(`cbot.insight.wasde.${key}`), value, text: show(value) }))}
      footer={t(world ? "cbot.insight.wasde.noteWorld" : "cbot.insight.wasde.note")}
    />
  )
}
