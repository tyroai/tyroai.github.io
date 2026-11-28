import { Overall } from "@/cbot/ui"
import { useLocale } from "@/hooks/useLocale"

const num = (v) => typeof v === "number" && Number.isFinite(v)

/**
 * Arz nereye gidiyor: yurt içi kullanım + ihracat + sezon sonu stok (toplamı toplam arza eşittir).
 * Yurt içi kullanım kaynakta hazır yoksa toplam kullanımdan ihracat çıkarılarak bulunur. Üç parça
 * aynı birimde ve eksiksiz değilse çizilmez; eksik değer 0 sayılmaz.
 */
export function SupplySplit({ entries, period, i, fmt, region }) {
  const { t } = useLocale()
  const entry = (id) => entries.find((e) => e.id === id)
  const read = (id) => entry(id)?.get(period, i) ?? null
  const direct = read("domestic")
  const useTotal = read("useTotal")
  const exported = read("exports")
  const ending = read("ending")
  const domestic = num(direct) ? direct : num(useTotal) && num(exported) ? useTotal - exported : null
  const ids = ["exports", "ending", num(direct) ? "domestic" : "useTotal"]
  const unit = entry("ending")?.unit
  if (![domestic, exported, ending].every((v) => num(v) && v >= 0) || !ids.every((id) => entry(id)?.unit === unit)) return null
  const decimals = entry("ending").decimals
  const show = (v) => `${fmt.num(v, decimals)} ${fmt.unit(unit)}`
  return (
    <Overall
      title={t("cbot.insight.wasde.title")}
      subtitle={t("cbot.insight.wasde.subtitle", { period, region })}
      total={fmt.num(domestic + exported + ending, decimals)}
      unit={fmt.unit(unit)}
      segments={[
        { key: "domestic", label: t("cbot.insight.wasde.domestic"), value: domestic, text: show(domestic) },
        { key: "exports", label: t("cbot.insight.wasde.exports"), value: exported, text: show(exported) },
        { key: "ending", label: t("cbot.insight.wasde.ending"), value: ending, text: show(ending) },
      ]}
      footer={t("cbot.insight.wasde.note")}
    />
  )
}
