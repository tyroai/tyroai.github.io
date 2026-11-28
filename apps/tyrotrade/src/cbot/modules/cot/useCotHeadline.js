import { useMemo } from "react"
import { useCbotData } from "@/cbot/data/useCbotData"
import { dirOf } from "@/cbot/lib/headline"
import { cotReadKey } from "@/cbot/lib/read"
import { sparkProps } from "@/cbot/lib/spark"
import { compactTips, datedLabel, makeTip } from "@/cbot/lib/tips"
import { useProductName } from "@/cbot/useProductName"
import { formatDate } from "@/freight/lib/format"
import { useLocale } from "@/hooks/useLocale"
import { DEFAULT_BASIS, buildSnapshot, chartRows, contractsFor, seriesFor } from "./logic"
import { useCotFormat } from "./useCotFormat"

const SPARK_WEEKS = 40
const has = (v) => v !== null && v !== undefined

/**
 * Dashboard özeti: Managed Money net pozisyonu ve haftalık değişimi (Futures Only), son 6 ayın çizgisi.
 * Buğdayda üç sözleşme olduğundan her biri ayrı öğedir (ilki ana kalem). Tek sözleşmeli ürünlerde şerit
 * üçe tamamlanır: üretici/tüccar net pozisyonu ve toplam açık pozisyon. Değişim önceki rapor tam 7 gün
 * önceyse vardır, yoksa hiç gösterilmez.
 */
export function useCotHeadline(product) {
  const { t } = useLocale()
  const fmt = useCotFormat()
  const { nameLc } = useProductName(product)
  const { status, data } = useCbotData("cot")
  return useMemo(() => {
    if (status !== "ready") return { status, items: [] }
    const contracts = contractsFor(data, product)
    const wow = t("cbot.cot.headline.wow")
    const weeks = (n) => t("cbot.spark.lastWeeks", { n })
    const line = (dates, values) =>
      sparkProps(dates.map((d, i) => ({ value: values[i], label: formatDate(d), text: has(values[i]) ? `${fmt.int(values[i])} ${t("cbot.cot.unit")}` : undefined })), SPARK_WEEKS, weeks)
    const change = (v) => (has(v) ? { delta: fmt.signed(v), deltaDir: dirOf(v), deltaLabel: wow } : {})
    const items = contracts.flatMap((c, k) => {
      const series = seriesFor(data, DEFAULT_BASIS, c.code)
      const snap = buildSnapshot(series)
      const mm = snap?.groups.find((g) => g.id === "mm")
      if (!mm) return []
      const contract = contracts.length > 1 ? t(`cbot.cot.contract.${c.code}`) : null
      const rows = chartRows(series, "6m")
      const item = {
        id: `cot-mm-${c.code}`,
        primary: k === 0,
        label: contract ? t("cbot.cot.headline.mmOf", { contract }) : t("cbot.cot.headline.mm"),
        value: fmt.int(mm.net),
        unit: t("cbot.cot.unit"),
        ...line(rows.map((r) => r.date), rows.map((r) => r.mm)),
        ...change(mm.change),
      }
      if (has(mm.net)) {
        // Kalın parçalar tek yer tutucudan çıkar (`side`, `value`, `change`); tooltip o metne göre aranır.
        const side = t(`cbot.story.cot.side.${mm.net < 0 ? "sell" : "buy"}`)
        const value = fmt.int(Math.abs(mm.net))
        const change = fmt.signed(mm.change)
        item.story = t(`cbot.story.cot.${mm.net < 0 ? "short" : "long"}${has(mm.change) ? "Week" : ""}`, {
          name: contract ?? nameLc,
          side,
          value,
          change,
        })
        item.read = t(`cbot.read.cot.${cotReadKey(mm.net, mm.change)}`)
        const contractsOf = (v) => (has(v) ? `${fmt.int(v)} ${t("cbot.cot.unit")}` : null)
        const group = t("cbot.cot.group.mm")
        item.tips = compactTips({
          [side]: makeTip(
            group,
            [
              { label: t("cbot.tip.cot.long"), value: contractsOf(mm.long) },
              { label: t("cbot.tip.cot.short"), value: contractsOf(mm.short) },
              { label: t("cbot.tip.cot.net"), value: contractsOf(mm.net) },
            ],
            t("cbot.term.cotManagedMoney"),
          ),
          [value]: makeTip(group, [
            { label: datedLabel(t, "cbot.tip.cot.netNow", "cbot.tip.cot.net", snap.period), value: contractsOf(mm.net) },
            { label: datedLabel(t, "cbot.tip.cot.netPrev", "cbot.tip.cot.net", snap.prevPeriod), value: contractsOf(mm.netPrev) },
            { label: datedLabel(t, "cbot.tip.cot.netYear", "cbot.tip.cot.net", snap.lastYearPeriod), value: contractsOf(mm.netLastYear) },
            { label: t("cbot.tip.cot.share"), value: has(mm.shareOfOi) ? fmt.pct(mm.shareOfOi) : null },
          ]),
          ...(has(mm.change) && change !== value
            ? {
                [change]: makeTip(group, [
                  { label: datedLabel(t, "cbot.tip.cot.netNow", "cbot.tip.cot.net", snap.period), value: contractsOf(mm.net) },
                  { label: datedLabel(t, "cbot.tip.cot.netPrev", "cbot.tip.cot.net", snap.prevPeriod), value: contractsOf(mm.netPrev) },
                  { label: t("cbot.tip.cot.change"), value: `${fmt.signed(mm.change)} ${t("cbot.cot.unit")}` },
                ]),
              }
            : {}),
        })
      }
      if (contracts.length > 1) return [item]
      // Tek sözleşme: fonların karşı tarafı (üretici/tüccar) ve piyasanın büyüklüğü (açık pozisyon).
      const prod = snap.groups.find((g) => g.id === "prod")
      const extras = []
      if (prod && has(prod.net)) {
        extras.push({
          id: "cot-prod",
          label: t("cbot.cot.headline.prod"),
          value: fmt.int(prod.net),
          unit: t("cbot.cot.unit"),
          ...line(rows.map((r) => r.date), rows.map((r) => r.prod)),
          ...change(prod.change),
        })
      }
      if (has(snap.oi?.value)) {
        extras.push({
          id: "cot-oi",
          label: t("cbot.cot.headline.oi"),
          value: fmt.int(snap.oi.value),
          unit: t("cbot.cot.unit"),
          ...line(series.d, series.oi),
          ...change(snap.oi.change),
        })
      }
      return [item, ...extras]
    })
    return { status, items }
  }, [status, data, product, t, fmt, nameLc])
}
