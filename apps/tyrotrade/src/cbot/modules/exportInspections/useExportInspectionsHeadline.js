import { useMemo } from "react"
import { useCbotData } from "@/cbot/data/useCbotData"
import { absText, dirOf, storyKey } from "@/cbot/lib/headline"
import { readDir } from "@/cbot/lib/read"
import { sparkProps } from "@/cbot/lib/spark"
import { compactTips, datedLabel, makeTip } from "@/cbot/lib/tips"
import { useProductName } from "@/cbot/useProductName"
import { useLocale } from "@/hooks/useLocale"
import { fmtMmt, fmtPct, MISSING } from "../exportSales/format"
import { pctChange } from "../exportSales/numeric"
import { inspectionRows, nationalFigures, nationalSeries } from "./inspectionsLogic"

const PCT = "cbot.exportInspections.pct"
const WEEKS = 26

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
        value: fmtMmt(value),
        unit: "MMT",
        ...sparkProps(
          nationalSeries(rows, mode).map((w) => ({ value: w.current, label: t("cbot.spark.week", { n: w.week }), text: `${fmtMmt(w.current)} MMT` })),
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
      const amount = `${week.value} MMT`
      const pctText = n === null ? null : t(PCT, { v: n })
      week.story = t(storyKey("cbot.story.insp", change, 1), { productLc: nameLc, amount, n: pctText })
      if (change !== null) week.read = t(`cbot.read.insp.${readDir(change, 5)}`)
      const mmt = (v) => (v === null || v === undefined ? null : `${fmtMmt(v)} MMT`)
      const pctOf = (base) => {
        const text = fmtPct(pctChange(f.thisWeek, base), t, PCT)
        return text === MISSING ? null : text
      }
      week.tips = compactTips({
        [amount]: makeTip(week.label, [
          { label: datedLabel(t, "cbot.tip.thisWeek", "cbot.tip.thisWeekPlain", f.date), value: mmt(f.thisWeek) },
          { label: datedLabel(t, "cbot.tip.lastWeek", "cbot.tip.lastWeekPlain", f.lastWeekDate), value: mmt(f.lastWeek) },
          { label: datedLabel(t, "cbot.tip.lastYear", "cbot.tip.lastYearPlain", f.lastYearDate), value: mmt(f.lastYearWeek) },
          { label: t("cbot.tip.avg5"), value: mmt(f.avg5) },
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
    const weekly = nationalSeries(rows, "weekly")
    const weeksOf = (key) =>
      sparkProps(
        weekly.map((w) => ({ value: w[key], label: t("cbot.spark.week", { n: w.week }), text: `${fmtMmt(w[key])} MMT` })),
        WEEKS,
        (n) => t("cbot.spark.lastWeeks", { n }),
      )
    const versus = (id, label, base, deltaKey, sparkKey) => {
      const change = pctChange(f.thisWeek, base)
      const delta = fmtPct(change, t, PCT)
      return {
        id,
        label,
        value: fmtMmt(base),
        unit: "MMT",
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
