import { useCallback, useEffect, useState } from "react"
import { useMsal } from "@azure/msal-react"
import {
  fetchMeetingInsight,
  forgetMeetingIdentity,
  grantMeetingScopes,
  INSIGHT,
} from "@/lib/meetingInsights"
import { onSessionClear } from "@/lib/sessionCache"

// Kesin cevaplar (özet ya da "yok") bellekte; çıkışta düşer (`lib/sessionCache`).
const cache = new Map()
const MIN = 60_000
// Copilot özeti toplantı bitince birkaç saat içinde gelir: yeni biten toplantının
// "yok" cevabı yarım saat sonra yeniden sorulur, oturum boyunca saklanmaz (her bakış Graph'a
// iki istek; özet geç gelse de en çok 30 dk gecikir).
const RECENT_MS = 6 * 60 * MIN
const RECHECK_MS = 30 * MIN

// "Soramadık" cevapları arka plan okuması (Kadran'ın 30 dakikalık bakışı) için ayrı tutulur:
// izin yoksa (Copilot lisansı yok) oturum boyu, hata varsa 30 dk yeniden sorulmaz. Öncesi her
// bakışta toplantı başına iki Graph çağrısıydı. Kancanın "tekrar dene" ve izin vermesi bunu siler.
const failures = new Map() // anahtar → { until, value }

export function clearMeetingInsightCache() {
  cache.clear()
  failures.clear()
  forgetMeetingIdentity()
}
onSessionClear(clearMeetingInsightCache)

function cached(key, event) {
  const v = cache.get(key)
  if (!v) return null
  const now = Date.now()
  const recent = event?.end && now - event.end.getTime() < RECENT_MS
  if (v.status === INSIGHT.none && recent && now - v.at > RECHECK_MS) {
    cache.delete(key)
    return null
  }
  return v
}

const keyOf = (event) =>
  event?.joinUrl ? `${event.joinUrl}|${event.start?.getTime?.() ?? ""}` : null

/**
 * Kanca dışından önbellekli tek sorgu (birden çok toplantıyı birden soran yerler: Kadran'ın
 * "toplantı özetin var"ı). Kancayla aynı önbellek; "soramadık" önbelleğe girmez.
 */
export async function loadMeetingInsight(instance, account, event) {
  const key = keyOf(event)
  if (!key) return { status: INSIGHT.none }
  const hit = cached(key, event)
  if (hit) return hit
  const failed = failures.get(key)
  if (failed && Date.now() < failed.until) return failed.value
  const value = await fetchMeetingInsight(instance, account, event)
  if (value.status === INSIGHT.ready || value.status === INSIGHT.none)
    cache.set(key, { ...value, at: Date.now() })
  else
    failures.set(key, {
      value,
      until: value.status === INSIGHT.denied ? Infinity : Date.now() + RECHECK_MS,
    })
  return value
}

/**
 * Bir toplantının yapay zekâ özeti (`lib/meetingInsights`). `event` yoksa
 * istek atılmaz. "Soramadık" (izin, hata) önbelleğe girmez: izin verilince ya
 * da yeniden denenince tekrar sorulur.
 */
export function useMeetingInsight(event) {
  const { instance, accounts } = useMsal()
  const account = accounts[0] ?? null
  const key = keyOf(event)
  const [loaded, setLoaded] = useState(null) // { key, value }
  const [nonce, setNonce] = useState(0)

  useEffect(() => {
    if (!key || cached(key, event)) return undefined
    let live = true
    fetchMeetingInsight(instance, account, event).then((value) => {
      if (value.status === INSIGHT.ready || value.status === INSIGHT.none)
        cache.set(key, { ...value, at: Date.now() })
      if (live) setLoaded({ key, value })
    })
    return () => {
      live = false
    }
    // `event` her çizimde yeni olabilir; kimliği `key` taşıyor.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, nonce, instance, account])

  const retry = useCallback(() => {
    if (key) cache.delete(key)
    failures.clear()
    setLoaded(null)
    setNonce((n) => n + 1)
  }, [key])

  const grant = useCallback(async () => {
    if (await grantMeetingScopes(instance, account)) retry()
  }, [instance, account, retry])

  if (!key) return { status: INSIGHT.none, retry, grant }
  const value = cache.get(key) ?? (loaded?.key === key ? loaded.value : { status: INSIGHT.loading })
  return { ...value, retry, grant }
}
