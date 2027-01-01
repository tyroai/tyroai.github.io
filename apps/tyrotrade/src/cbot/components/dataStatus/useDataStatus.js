import { useMemo } from "react"
import { useCbotData } from "@/cbot/data/useCbotData"
import { useNow } from "@/cbot/dashboard/useNow"
import { buttonState, sourceRows, splitDuration } from "@/cbot/lib/schedule/status"
import { ET, TR } from "@/cbot/lib/schedule/time"
import { localeToIntl } from "@/lib/numberLocale"

export function useDataStatus() {
  const { status, data } = useCbotData("manifest")
  const now = useNow(30_000)
  const rows = useMemo(() => (data ? sourceRows(data, now) : []), [data, now])
  return { status, rows, worst: rows.length ? buttonState(rows) : null }
}

export function formatDuration(ms, t) {
  const { d, h, m } = splitDuration(ms)
  const D = t("cbot.ds.dur.d", { n: d })
  const H = t("cbot.ds.dur.h", { n: h })
  const M = t("cbot.ds.dur.m", { n: m })
  if (d >= 10) return D
  if (d >= 1) return h ? `${D} ${H}` : D
  if (h >= 1) return m ? `${H} ${M}` : H
  return M
}

const cache = new Map()
function fmt(locale, zone, withDate) {
  const key = `${locale}|${zone}|${withDate}`
  if (!cache.has(key)) {
    cache.set(
      key,
      new Intl.DateTimeFormat(localeToIntl(locale), {
        timeZone: zone,
        ...(withDate ? { weekday: "short", day: "numeric", month: "short" } : { weekday: "short" }),
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23",
      }),
    )
  }
  return cache.get(key)
}

export function formatRelease(date, locale, t) {
  return {
    tr: `${fmt(locale, TR, true).format(date)} ${t("cbot.ds.tz.tr")}`,
    et: `${fmt(locale, ET, false).format(date)} ${t("cbot.ds.tz.et")}`,
  }
}
