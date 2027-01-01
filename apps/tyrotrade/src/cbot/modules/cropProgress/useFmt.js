import { useMemo } from "react"
import { PRODUCT_LABEL_KEY } from "@/cbot/products"
import { formatDate, formatNumber } from "@/freight/lib/format"
import { useLocale } from "@/hooks/useLocale"

const DASH = "—"

export function useFmt() {
  const { t } = useLocale()
  return useMemo(() => build(t), [t])
}

function build(t) {
  const pct = (v) => (v == null ? DASH : t("cbot.cropProgress.pct", { v: formatNumber(v, 0) }))
  const pts = (v) => {
    if (v == null) return DASH
    const sign = v > 0 ? "+" : v < 0 ? "−" : ""
    return t("cbot.cropProgress.pts", { v: `${sign}${formatNumber(Math.abs(v), 0)}` })
  }
  const stage = (id) => t(`cbot.cropProgress.stage.${id}`, id)
  const crop = (id) => t(`cbot.cropProgress.crop.${id}`, id)
  const series = (s, withCrop) => (withCrop ? `${crop(s.crop)} · ${stage(s.stage)}` : stage(s.stage))
  const title = (product, s, withCrop) => (withCrop ? series(s, true) : `${t(PRODUCT_LABEL_KEY[product])} · ${stage(s.stage)}`)
  const cropYear = (year) => t("cbot.cropProgress.cropYear", { year })
  const week = (period, released) =>
    released
      ? t("cbot.cropProgress.tip.weekReleased", { date: formatDate(period), released: formatDate(released) })
      : t("cbot.cropProgress.tip.week", { date: formatDate(period) })
  return { t, pct, pts, stage, crop, series, title, cropYear, week }
}
