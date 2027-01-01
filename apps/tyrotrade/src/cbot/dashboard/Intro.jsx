import { useDataStatus } from "@/cbot/components/dataStatus/useDataStatus"
import { useLocale } from "@/hooks/useLocale"
import { localeToIntl } from "@/lib/numberLocale"
import { useNow } from "./useNow"

export function Kicker() {
  const { t, locale } = useLocale()
  const now = useNow()
  const { rows } = useDataStatus()
  const stale = rows.some((r) => r.state === "late" || r.state === "check")
  const intl = localeToIntl(locale)
  const day = new Intl.DateTimeFormat(intl, { day: "numeric", month: "long", weekday: "long" }).format(now)
  const time = new Intl.DateTimeFormat(intl, { hour: "2-digit", minute: "2-digit" }).format(now)
  return (
    <>
      {rows.length ? (
        <span className="cbot-pill" data-tone={stale ? "warn" : "ok"}>
          {t(stale ? "cbot.dashboard.live.warn" : "cbot.dashboard.live.ok")}
        </span>
      ) : null}
      <span className="cbot-when">{`${day} · ${time}`}</span>
    </>
  )
}
