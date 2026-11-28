import { useCbotData } from "@/cbot/data/useCbotData"
import { useLocale } from "@/hooks/useLocale"
import { useMe } from "@/hooks/useMe"
import { localeToIntl } from "@/lib/numberLocale"
import { useNow } from "./useNow"

/** Selamlama dilimleri tyroTrade ana sayfasıyla aynı. */
function greetingKey(hour) {
  if (hour >= 5 && hour < 12) return "chat.greeting.morning"
  if (hour >= 12 && hour < 18) return "chat.greeting.afternoon"
  if (hour >= 18 && hour < 22) return "chat.greeting.evening"
  return "chat.greeting.night"
}

/**
 * Üst satır: veri durumu hapı + bugünün tarihi ve saati. Hap, kaynaklardan biri son çekimde hata
 * verdiyse uyarı tonuna döner; durum henüz bilinmiyorsa hiç çizilmez (varsayımla "güncel" denmez).
 */
export function Kicker() {
  const { t, locale } = useLocale()
  const now = useNow()
  const { status, data } = useCbotData("manifest")
  const stale = Object.values(data?.sources ?? {}).some((s) => s?.status === "error")
  const intl = localeToIntl(locale)
  const day = new Intl.DateTimeFormat(intl, { day: "numeric", month: "long", weekday: "long" }).format(now)
  const time = new Intl.DateTimeFormat(intl, { hour: "2-digit", minute: "2-digit" }).format(now)
  return (
    <>
      {status === "ready" ? (
        <span className="cbot-pill" data-tone={stale ? "warn" : "ok"}>
          {t(stale ? "cbot.dashboard.live.warn" : "cbot.dashboard.live.ok")}
        </span>
      ) : null}
      <span className="cbot-when">{`${day} · ${time}`}</span>
    </>
  )
}

/** Büyük başlık: günün saatine göre selamlama ve adın ilk sözcüğü (marka renginde). */
export function Greeting() {
  const { t } = useLocale()
  const me = useMe()
  const now = useNow()
  const first = (me.name || "").split(" ")[0]
  const greeting = t(greetingKey(now.getHours()))
  if (!first) return <>{greeting}!</>
  return (
    <>
      {greeting}, <span className="cbot-name">{first}</span>!
    </>
  )
}
