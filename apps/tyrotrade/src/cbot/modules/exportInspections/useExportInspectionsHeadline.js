import { useMemo } from "react"
import { useCbotData } from "@/cbot/data/useCbotData"
import { absText, dirOf, storyKey } from "@/cbot/lib/headline"
import { readDir } from "@/cbot/lib/read"
import { sparkProps } from "@/cbot/lib/spark"
import { compactTips, datedLabel, makeTip } from "@/cbot/lib/tips"
import { useProductName } from "@/cbot/useProductName"
import { useLocale } from "@/hooks/useLocale"
import { fmtPct, fmtVol, MISSING } from "../exportSales/format"
import { pctChange } from "../exportSales/numeric"
import { inspectionRows, nationalFigures, nationalSeries } from "./inspectionsLogic"

const PCT = "cbot.exportInspections.pct"
const WEEKS = 26

/**
 * Dashboard özeti: son haftanın denetim hacmi (geçen yılın aynı haftasına göre) ve MY başından toplam
 * (önceki MY'ye göre). Her kalemin çizgisi bu pazarlama yılının haftalık ya da birikimli serisidir.
 */
export function useExportInspectionsHeadline(product) {
  const { t } = useLocale()
  const { nameLc } = useProductName(product)
  const { status, data } = useCbotData("export-inspections")
  return useMemo(() => {
    if (status !== "ready") return { status, items: [] }
    const rows = inspectionRows(data, product)
    const f = rows ? nationalFigures(rows) : null
    if (!f) return { status, items: [] }
    const item = (id, label, value, base, deltaKey, mode) => {
      const change = pctChange(value, base)
      const delta = fmtPct(change, t, PCT)
      return {
        id,
        primary: id === "week",
        label,
        value: fmtVol(value),
        unit: "MT",
        ...sparkProps(
          nationalSeries(rows, mode).map((w) => ({ value: w.current, label: t("cbot.spark.week", { n: w.week }), text: `${fmtVol(w.current)} MT` })),
          WEEKS,
          (n) => t("cbot.spark.lastWeeks", { n }),
        ),
        ...(delta === MISSING ? {} : { delta, deltaDir: dirOf(change, 1), deltaLabel: t(deltaKey) }),
      }
    }
    const week = item("week", t("cbot.exportInspections.headline.week"), f.thisWeek, f.lastYearWeek, "cbot.exportInspections.headline.vsYear", "weekly")
    const mytd = item("mytd", t("cbot.exportInspections.headline.mytd"), f.mytd, f.prevMytd, "cbot.exportInspections.headline.vsPrevMy", "cumulative")
    if (week.value !== MISSING) {
      const change = pctChange(f.thisWeek, f.lastYearWeek)
      const n = absText(change, 1)
      // Kalın parçalar tek yer tutucudan çıkar (`amount`, `n`); tooltip o metne göre aranır.
      const amount = `${week.value} MT`
      const pctText = n === null ? null : t(PCT, { v: n })
      week.story = t(storyKey("cbot.story.insp", change, 1), { productLc: nameLc, amount, n: pctText })
      if (change !== null) week.read = t(`cbot.read.insp.${readDir(change, 5)}`)
      const mt = (v) => (v === null || v === undefined ? null : `${fmtVol(v)} MT`)
      const pctOf = (base) => {
        const text = fmtPct(pctChange(f.thisWeek, base), t, PCT)
        return text === MISSING ? null : text
      }
      week.tips = compactTips({
        [amount]: makeTip(week.label, [
          { label: datedLabel(t, "cbot.tip.thisWeek", "cbot.tip.thisWeekPlain", f.date), value: mt(f.thisWeek) },
          { label: datedLabel(t, "cbot.tip.lastWeek", "cbot.tip.lastWeekPlain", f.lastWeekDate), value: mt(f.lastWeek) },
          { label: datedLabel(t, "cbot.tip.lastYear", "cbot.tip.lastYearPlain", f.lastYearDate), value: mt(f.lastYearWeek) },
          { label: t("cbot.tip.avg5"), value: mt(f.avg5) },
        ]),
        ...(pctText
          ? {
              [pctText]: makeTip(t("cbot.tip.compare"), [
                { label: t("cbot.tip.vsLastWeek"), value: pctOf(f.lastWeek) },
                { label: t("cbot.tip.vsLastYear"), value: pctOf(f.lastYearWeek) },
                { label: t("cbot.tip.vsAvg5"), value: pctOf(f.avg5) },
              ]),
            }
          : {}),
      })
    }
    // Üçüncü gösterge: aynı haftanın 5 yıl ortalaması; yoksa önceki hafta. Delta bu haftanın ona göre farkıdır.
    const weekly = nationalSeries(rows, "weekly")
    const weeksOf = (key) =>
      sparkProps(
        weekly.map((w) => ({ value: w[key], label: t("cbot.spark.week", { n: w.week }), text: `${fmtVol(w[key])} MT` })),
        WEEKS,
        (n) => t("cbot.spark.lastWeeks", { n }),
      )
    const versus = (id, label, base, deltaKey, sparkKey) => {
      const change = pctChange(f.thisWeek, base)
      const delta = fmtPct(change, t, PCT)
      return {
        id,
        label,
        value: fmtVol(base),
        unit: "MT",
        ...weeksOf(sparkKey),
        ...(delta === MISSING ? {} : { delta, deltaDir: dirOf(change, 1), deltaLabel: t(deltaKey) }),
      }
    }
    const extras = [
      versus("avg5", t("cbot.exportInspections.headline.avg"), f.avg5, "cbot.exportInspections.headline.vsAvg", "avg5"),
      versus("lastWeek", t("cbot.exportInspections.headline.lastWeek"), f.lastWeek, "cbot.exportInspections.headline.vsLastWeek", "current"),
    ].filter((x) => x.value !== MISSING)
    return { status, items: [week, mytd, ...extras] }
  }, [status, data, product, t, nameLc])
}
