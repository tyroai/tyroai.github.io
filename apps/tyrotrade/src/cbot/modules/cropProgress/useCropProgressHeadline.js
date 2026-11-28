import { useMemo } from "react"
import { useCbotData } from "@/cbot/data/useCbotData"
import { absText, dirOf, storyKey } from "@/cbot/lib/headline"
import { readDir } from "@/cbot/lib/read"
import { sparkProps } from "@/cbot/lib/spark"
import { compactTips, makeTip } from "@/cbot/lib/tips"
import { formatDate } from "@/freight/lib/format"
import { addDays, buildSeason, diff, listSeries, pickDefault, snapshotOf, yearOf } from "./cropData"
import { useFmt } from "./useFmt"

/**
 * Dashboard özeti: ürünün son raporda yayınlanan en ileri aşaması (ör. hasat %) ulusal olarak, geçen
 * haftaya göre puan farkıyla. Şerit üçe tamamlanır; sıra: ana aşama, Condition (yayınlanıyorsa), geçen yıl
 * ve 5 yıl ortalaması (yayınlanıyorsa), bir önceki aşama. Eksik karşılaştırma (ör. geçen yıl NA) kalem
 * olarak hiç çizilmez; 0'a çevrilmez. `meter`: aşama yüzdesi (0–100), `spark`: bu mevsimin haftalık çizgisi.
 */
export function useCropProgressHeadline(product) {
  const { status, data } = useCbotData("crop-progress")
  const { t, crop, title, pct, pts } = useFmt()
  return useMemo(() => {
    if (status !== "ready" || !data) return { status, items: [] }
    const list = listSeries(data, product)
    const main = list.find((s) => s.key === pickDefault(list))
    if (!main) return { status, items: [] }

    const withCrop = new Set(list.map((s) => s.crop)).size > 1
    const name = title(product, main, withCrop)
    const snap = snapshotOf(main.last)
    // Geçen yıl yayınlanmadıysa (NA) cümle haftalık ilerlemeyle kurulur; ikisi de yoksa yalnız değer.
    const story = (label, snap, lastYear) => {
      const byYear = lastYear !== null && lastYear !== undefined
      const against = byYear ? lastYear : snap.vsPrevious
      const n = absText(against)
      return t(storyKey(byYear ? "cbot.story.crop" : "cbot.story.cropWeek", against), {
        name: label,
        value: pct(snap.value),
        pts: n === null ? "" : t("cbot.cropProgress.pts", { v: n }),
      })
    }
    // Tooltip: kalın parçalar değerin kendisi ve puan farkıdır; anahtar cümledeki metnin aynısıdır.
    const tips = (label, snap, vsYear, vsAvg) => {
      const text = (v) => (v == null ? null : pct(v))
      const signed = (v) => (v == null ? null : pts(v))
      const against = vsYear ?? snap.vsPrevious
      const ptsKey = against == null ? null : t("cbot.cropProgress.pts", { v: absText(against) })
      return compactTips({
        [pct(snap.value)]: makeTip(label, [
          { label: t("cbot.tip.thisWeek", { date: formatDate(snap.period) }), value: pct(snap.value) },
          { label: t("cbot.tip.lastWeek", { date: formatDate(addDays(snap.period, -7)) }), value: text(snap.previous) },
          { label: t("cbot.tip.lastYearPlain"), value: text(snap.lastYear) },
          { label: t("cbot.tip.avg5"), value: text(snap.average) },
        ]),
        ...(ptsKey
          ? {
              [ptsKey]: makeTip(t("cbot.tip.compare"), [
                { label: t("cbot.tip.vsLastWeek"), value: signed(snap.vsPrevious) },
                { label: t("cbot.tip.vsLastYear"), value: signed(vsYear) },
                { label: t("cbot.tip.vsAvg5"), value: signed(vsAvg) },
              ]),
            }
          : {}),
      })
    }
    // Yorum: önce 5 yıl ortalamasına, yoksa geçen yıla göre; ikisi de yoksa yorum yazılmaz.
    const read = (vsAvg, vsYear) => {
      const against = vsAvg ?? vsYear
      if (against === null || against === undefined) return undefined
      const dir = readDir(against, 3)
      const basis = vsAvg !== null && vsAvg !== undefined ? "average" : "year"
      return t(`cbot.read.crop.${dir}`, { base: t(`cbot.read.crop.${dir === "flat" ? "baseWith" : "base"}.${basis}`) })
    }
    const change = (v, label) => (v == null ? {} : { delta: pts(v), deltaDir: dirOf(v), deltaLabel: label })
    const vsLastYear = diff(snap.value, snap.lastYear)
    const vsAverage = diff(snap.value, snap.average)
    const season = sparkProps(
      buildSeason(main.series, yearOf(snap.period)).map((r) => ({ value: r.thisYear, label: formatDate(r.period), text: pct(r.thisYear) })),
      60,
      (n) => t("cbot.spark.thisSeason", { n }),
    )
    const vsWeek = t("cbot.cropProgress.headline.vsLastWeek")

    const items = [
      {
        id: "stage",
        primary: true,
        label: name,
        value: snap.value,
        unit: "%",
        meter: snap.value ?? undefined,
        ...season,
        ...change(snap.vsPrevious, vsWeek),
        ...(snap.value == null ? {} : { story: story(name, snap, vsLastYear), read: read(vsAverage, vsLastYear), tips: tips(name, snap, vsLastYear, vsAverage) }),
      },
    ]
    const cond = list.find((s) => s.stage === "condition" && s.inLatest)
    if (cond) {
      const c = snapshotOf(cond.last)
      items.push({
        id: "condition",
        label: `${crop(cond.crop)} · ${t("cbot.cropProgress.row.goodExcellent")}`,
        value: c.value,
        unit: "%",
        meter: c.value ?? undefined,
        ...change(c.vsPrevious, vsWeek),
      })
    }
    if (snap.lastYear != null) {
      items.push({
        id: "stageLastYear",
        label: t("cbot.cropProgress.headline.lastYear", { name }),
        value: snap.lastYear,
        unit: "%",
        meter: snap.lastYear,
        ...change(vsLastYear, t("cbot.cropProgress.headline.vsLastYear")),
      })
    }
    if (snap.average != null) {
      items.push({
        id: "stageAverage",
        label: t("cbot.cropProgress.headline.average", { name }),
        value: snap.average,
        unit: "%",
        meter: snap.average,
        ...change(vsAverage, t("cbot.cropProgress.headline.vsAverage")),
      })
    }
    // Bir önceki aşama: aynı üründe bir alt sıradaki aşama (ör. hasat için olgunlaşma). Son raporda yayınlanmıyorsa
    // (aşama bitmiş) değerin tarihi etikete yazılır: eski rakam güncelmiş gibi görünmez.
    const at = list.findIndex((s) => s.key === main.key)
    const earlier = list.slice(0, at).filter((s) => s.crop === main.crop && s.stage !== "condition").at(-1)
    if (earlier) {
      const e = snapshotOf(earlier.last)
      const label = title(product, earlier, withCrop)
      items.push({
        id: "earlierStage",
        label: earlier.inLatest ? label : `${label} · ${formatDate(e.period)}`,
        value: e.value,
        unit: "%",
        meter: e.value ?? undefined,
        ...(earlier.inLatest ? change(e.vsPrevious, vsWeek) : {}),
      })
    }
    // Hâlâ üçten azsa geçen haftanın değeri tamamlar.
    if (items.length < 3 && snap.previous != null) {
      items.push({
        id: "stageLastWeek",
        label: t("cbot.cropProgress.headline.lastWeek", { name }),
        value: snap.previous,
        unit: "%",
        meter: snap.previous,
      })
    }
    return { status, period: data.period, items }
  }, [status, data, product, t, crop, title, pct, pts])
}
