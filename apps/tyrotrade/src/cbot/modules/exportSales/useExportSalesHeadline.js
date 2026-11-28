import { useMemo } from "react"
import { useCbotData } from "@/cbot/data/useCbotData"
import { absText, dirOf, storyKey } from "@/cbot/lib/headline"
import { readDir } from "@/cbot/lib/read"
import { sparkProps } from "@/cbot/lib/spark"
import { compactTips, datedLabel, makeTip } from "@/cbot/lib/tips"
import { useProductName } from "@/cbot/useProductName"
import { useLocale } from "@/hooks/useLocale"
import { fmtPct, fmtVol, MISSING } from "./format"
import { pctChange } from "./numeric"
import { compareSales, salesRows, salesWeekSeries } from "./salesLogic"
import { METRIC_KEY } from "./salesTableModel"

const ITEMS = ["netSales", "exports", "commitments"]
const PCT = "cbot.exportSales.pct"
const WEEKS = 26

/**
 * Dashboard özeti: bu haftanın net satışı, ihracatı ve toplam taahhüdü (MT), geçen yılın aynı haftasına
 * göre; her biri için bu pazarlama yılının haftalık çizgisi. Net satış ana kalemdir (hikâye cümlesi onun).
 */
export function useExportSalesHeadline(product) {
  const { t } = useLocale()
  const { nameLc } = useProductName(product)
  const { status, data } = useCbotData("export-sales")
  return useMemo(() => {
    if (status !== "ready") return { status, items: [] }
    const rows = salesRows(data, product)
    const snapshot = compareSales(rows)
    if (!snapshot) return { status, items: [] }
    const items = ITEMS.map((id) => {
      const m = snapshot.metrics.find((x) => x.id === id)
      const change = pctChange(m.now, m.lastYear)
      const delta = fmtPct(change, t, PCT)
      const value = fmtVol(m.now)
      const item = {
        id,
        primary: id === "netSales",
        label: t(METRIC_KEY[id]),
        value,
        unit: "MT",
        ...sparkProps(
          salesWeekSeries(rows, id).map((w) => ({ value: w.current, label: t("cbot.spark.week", { n: w.week }), text: `${fmtVol(w.current)} MT` })),
          WEEKS,
          (n) => t("cbot.spark.lastWeeks", { n }),
        ),
        ...(delta === MISSING
          ? {}
          : { delta, deltaDir: dirOf(change, 1), deltaLabel: t("cbot.exportSales.headline.vsYear") }),
      }
      if (id === "netSales" && value !== MISSING) {
        const n = absText(change, 1)
        // Kalın parçalar tek yer tutucudan çıkar (`amount`, `n`); tooltip o metne göre aranır.
        const amount = `${value} MT`
        const pctText = n === null ? null : t(PCT, { v: n })
        item.story = t(storyKey("cbot.story.sales", change, 1), { productLc: nameLc, amount, n: pctText })
        if (change !== null) item.read = t(`cbot.read.sales.${readDir(change, 5)}`)
        const mt = (v) => (v === null || v === undefined ? null : `${fmtVol(v)} MT`)
        const pctOf = (base) => {
          const text = fmtPct(pctChange(m.now, base), t, PCT)
          return text === MISSING ? null : text
        }
        item.tips = compactTips({
          [amount]: makeTip(item.label, [
            { label: datedLabel(t, "cbot.tip.thisWeek", "cbot.tip.thisWeekPlain", snapshot.date), value: mt(m.now) },
            { label: datedLabel(t, "cbot.tip.lastWeek", "cbot.tip.lastWeekPlain", snapshot.previousDate), value: mt(m.previous) },
            { label: datedLabel(t, "cbot.tip.lastYear", "cbot.tip.lastYearPlain", snapshot.lastYearDate), value: mt(m.lastYear) },
            { label: t("cbot.tip.avg3"), value: mt(m.avg3) },
            { label: t("cbot.tip.avg5"), value: mt(m.avg5) },
          ]),
          ...(pctText
            ? {
                [pctText]: makeTip(t("cbot.tip.compare"), [
                  { label: t("cbot.tip.vsLastWeek"), value: pctOf(m.previous) },
                  { label: t("cbot.tip.vsLastYear"), value: pctOf(m.lastYear) },
                  { label: t("cbot.tip.vsAvg5"), value: pctOf(m.avg5) },
                ]),
              }
            : {}),
        })
      }
      return item
    })
    return { status, items }
  }, [status, data, product, t, nameLc])
}
