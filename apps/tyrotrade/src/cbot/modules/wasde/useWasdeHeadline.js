import { useMemo } from "react"
import { useCbotData } from "@/cbot/data/useCbotData"
import { absText, dirOf, storyKey } from "@/cbot/lib/headline"
import { readDir } from "@/cbot/lib/read"
import { sparkProps } from "@/cbot/lib/spark"
import { compactTips, makeTip } from "@/cbot/lib/tips"
import { useProductName } from "@/cbot/useProductName"
import { formatDate } from "@/freight/lib/format"
import { useLocale } from "@/hooks/useLocale"
import { useWasdeFormat } from "./format"
import { figureOf } from "./headline"
import { indexFile } from "./model"

// Bilançonun üç ayağı: arz (üretim), talep (toplam kullanım), kalan (sezon sonu stoku; ana gösterge).
// Bir ayak kaynakta yoksa (ör. şeker) sıradaki yedek kalem üçe tamamlar.
const CORE = [
  { id: "production", metric: "production", labelKey: "cbot.wasde.headline.production" },
  { id: "use", metric: "useTotal", labelKey: "cbot.wasde.headline.use" },
  { id: "ending", metric: "ending", labelKey: "cbot.wasde.headline.ending", primary: true },
]
const BACKUP = [
  { id: "beginning", metric: "beginning", labelKey: "cbot.wasde.headline.beginning" },
  { id: "exports", metric: "exports", labelKey: "cbot.wasde.headline.exports" },
  { id: "stu", metric: "stu", labelKey: "cbot.wasde.headline.stu" },
]
const MIN_ITEMS = 3

/** Dashboard için WASDE özeti: ABD üretimi, kullanımı ve sonuç stoku; önceki yayına göre değişim ve son yılların çizgisi. */
export function useWasdeHeadline(product) {
  const { t } = useLocale()
  const fmt = useWasdeFormat()
  const { nameLc } = useProductName(product)
  const { status, data } = useCbotData("wasde")
  const index = useMemo(() => (data ? indexFile(data) : null), [data])
  return useMemo(() => {
    if (status !== "ready" || !index) return { status, items: [] }
    const make = (spec) => {
      const figure = figureOf(index, product, spec.metric)
      if (!figure) return null
      const value = fmt.num(figure.value, figure.decimals)
      const unit = fmt.unit(figure.unit)
      const hasChange = figure.change !== null && figure.change !== undefined
      const item = {
        id: spec.id,
        primary: Boolean(spec.primary),
        label: t(spec.labelKey, { year: figure.period }),
        // Karta tıklayınca WASDE grafiği bu kalemi seçer (`WasdeView` ?metric= okur).
        link: `metric=${spec.metric}`,
        value,
        unit,
        ...sparkProps(
          figure.history.map((h) => ({ value: h.value, label: formatDate(h.date), text: `${fmt.num(h.value, figure.decimals)} ${unit}` })),
          figure.history.length,
          (n) => t("cbot.spark.lastReports", { period: figure.period, n }),
        ),
        ...(hasChange
          ? {
              delta: fmt.signed(figure.change, figure.decimals),
              deltaDir: dirOf(figure.change, figure.decimals),
              deltaLabel: t("cbot.wasde.headline.vsPrevious"),
            }
          : {}),
      }
      if (spec.primary) {
        // Kalın parçalar tek yer tutucudan çıkar (`amount`, `delta`); tooltip o metne göre aranır.
        const amount = `${value} ${unit}`
        const n = absText(figure.change, figure.decimals)
        const delta = n === null ? "" : `${n} ${unit}`
        item.story = t(storyKey("cbot.story.wasde", figure.change, figure.decimals), {
          period: figure.period,
          productLc: nameLc,
          amount,
          delta,
        })
        // Stokun %1'inden küçük değişim yorumda "değişmedi" sayılır.
        if (hasChange && figure.value) item.read = t(`cbot.read.wasde.${readDir((figure.change / Math.abs(figure.value)) * 100, 1)}`)
        const show = (v) => (v === null || v === undefined ? null : `${fmt.num(v, figure.decimals)} ${unit}`)
        const nowRow = { label: t("cbot.tip.wasde.now", { date: formatDate(figure.date) }), value: show(figure.value) }
        const previousRow = {
          label: figure.previousDate ? t("cbot.tip.wasde.previous", { date: formatDate(figure.previousDate) }) : "",
          value: show(figure.previous),
        }
        item.tips = compactTips({
          [amount]: makeTip(item.label, [
            nowRow,
            previousRow,
            { label: t("cbot.tip.wasde.lastSeason", { period: figure.lastPeriod }), value: show(figure.lastYear) },
          ]),
          [delta]: hasChange
            ? makeTip(t("cbot.tip.compare"), [
                previousRow,
                nowRow,
                { label: t("cbot.tip.wasde.change"), value: `${fmt.signed(figure.change, figure.decimals)} ${unit}` },
              ])
            : null,
        })
      }
      return item
    }
    const items = CORE.map(make).filter(Boolean)
    for (const spec of BACKUP) {
      if (items.length >= MIN_ITEMS) break
      const item = make(spec)
      if (item) items.push(item)
    }
    return { status, items }
  }, [status, index, product, t, fmt, nameLc])
}
