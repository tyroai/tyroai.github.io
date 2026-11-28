import { useMemo } from "react"
import { PRODUCT_LABEL_KEY } from "@/cbot/products"
import { formatNumber } from "@/freight/lib/format"
import { useLocale } from "@/hooks/useLocale"

const DASH = "—"

/** Yüzde ve puan biçimleri; işaretin yeri dile aittir (sözlükte), kod çıplak sayı verir. Eksik = "—". */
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
  /** Tek ürünlü sayfada yalnız aşama; buğdayda "Kış buğdayı · Ekim". */
  const series = (s, withCrop) => (withCrop ? `${crop(s.crop)} · ${stage(s.stage)}` : stage(s.stage))
  /** Başlık: tek ürünlü sayfada "Mısır · Hasat", buğdayda ürün adı zaten seride ("Kış buğdayı · Çıkış"). */
  const title = (product, s, withCrop) => (withCrop ? series(s, true) : `${t(PRODUCT_LABEL_KEY[product])} · ${stage(s.stage)}`)
  return { t, pct, pts, stage, crop, series, title }
}
