import { useMemo } from "react"
import { useCbotData } from "@/cbot/data/useCbotData"
import { calendarReadKey } from "@/cbot/lib/read"
import { compactTips, makeTip } from "@/cbot/lib/tips"
import { PRODUCT_LABEL_KEY } from "@/cbot/products"
import { formatDate } from "@/freight/lib/format"
import { useLocale } from "@/hooks/useLocale"
import { STAGES, buildRows, countToday, cropsFor } from "./model"
import { dayIndexOfDate } from "./windows"

/**
 * Dashboard özeti: bugün ekim ve hasat penceresinde olan eyalet sayısı (başla–bitir, bitiş
 * dahil). Tarih çizim anında okunur; buğdayda kışlık ve yazlık ayrı sayılır, çünkü aynı
 * eyalet ikisinde de görünür ve toplamak çift saymak olurdu. `meter`: pencerede olanların oranı.
 * Ana kalem bugün pencerede en çok eyalet olandır (mevsim dışında hepsi 0'dır, ilk kalem kalır); kalemler
 * pencerede olana göre dizilir. Sona, ana kalemin en yoğun aralıktaki eyalet sayısı eklenir: şerit üçe tamamlanır.
 */
export function useCalendarHeadline(product) {
  const { t, locale } = useLocale()
  const { status, data } = useCbotData("calendar")
  const today = dayIndexOfDate(new Date())

  const items = useMemo(() => {
    const all = cropsFor(data, product).flatMap((crop) => {
      const rows = buildRows(data, crop)
      const cropLabel = crop.variant ? t(`cbot.calendar.variant.${crop.variant}`) : t(PRODUCT_LABEL_KEY[crop.product])
      return STAGES.map((stage) => ({ id: `${crop.id}-${stage}`, stage, cropLabel, ...countToday(rows, stage, today) }))
    })
    // Ana kalemin cümlesi, yorumu ve tooltip'i. Kalın parça tek yer tutucudur (`ratio`).
    const states = (n) => t("cbot.tip.cal.states", { n })
    const primary = (x) => {
      const ratio = t("cbot.story.ratio", { inside: x.inside, total: x.total })
      return {
        story: t(`cbot.story.calendar.${x.stage}`, { crop: x.cropLabel, ratio }),
        read: t(`cbot.read.calendar.${calendarReadKey(x.inside, x.total)}`, {
          stage: t(`cbot.calendar.stage.${x.stage}`).toLocaleLowerCase(locale),
        }),
        tips: compactTips({
          [ratio]: makeTip(t(`cbot.calendar.headline.${x.stage}`, { crop: x.cropLabel }), [
            { label: t("cbot.tip.cal.inside"), value: states(x.inside) },
            { label: t("cbot.tip.cal.active"), value: states(x.mostActive) },
            { label: t("cbot.tip.cal.total"), value: states(x.total) },
            { label: t("cbot.tip.cal.today"), value: formatDate(new Date().toISOString().slice(0, 10)) },
          ]),
        }),
      }
    }
    const top = all.reduce((best, x) => (x.total && (!best || x.inside > best.inside) ? x : best), null)
    const ordered = [...all].sort((a, b) => b.inside - a.inside)
    const made = ordered.map((x) => ({
      id: x.id,
      primary: x === top,
      label: t(`cbot.calendar.headline.${x.stage}`, { crop: x.cropLabel }),
      value: x.total ? x.inside : null,
      unit: t("cbot.calendar.headline.unit", { n: x.total }),
      ...(x.total ? { meter: (x.inside / x.total) * 100 } : {}),
      ...(x === top ? primary(x) : {}),
    }))
    if (!top) return made
    return [
      ...made,
      {
        id: `${top.id}-active`,
        label: t("cbot.calendar.headline.active", {
          crop: top.cropLabel,
          stage: t(`cbot.calendar.stage.${top.stage}`).toLocaleLowerCase(locale),
        }),
        value: top.mostActive,
        unit: t("cbot.calendar.headline.unit", { n: top.total }),
        meter: (top.mostActive / top.total) * 100,
      },
    ]
  }, [data, product, today, t, locale])
  return { status, items }
}
