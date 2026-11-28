import { useCallback, useEffect, useRef, useState } from "react"
import { useLocation } from "react-router-dom"
import { EventType } from "@azure/msal-browser"
import { toast } from "sonner"
import { useLocale } from "@/hooks/useLocale"
import { msalInstance } from "@/lib/msal"
import { isInteractionRequired, probeSession, reenterSession } from "@/lib/sessionExpiry"
import { UpdateToast } from "./UpdateToast"

/**
 * ═══════════════════════════════════════════════════════════════════════
 *  "Oturumun sona erdi" kartı (2026-09-23, istek üzerine)
 * ═══════════════════════════════════════════════════════════════════════
 *
 * *"Token dolunca sign out uyarısı da yeni sürüm kartı gibi çıksın,
 * kullanıcıyı ekranda güncel tutalım."*
 *
 * ⚠️ **NEDEN GEREKLİ.** Açılıştaki kontrol (`isSessionAlive`, `main.jsx`)
 * uygulamayı AÇARKEN ölü oturumu yakalıyor. Açık duran sekmede ise yenileme
 * belirteci gün içinde ölünce (süre, iptal, parola değişimi) uygulama PARÇA
 * PARÇA çöküyordu: rakamlar gelmiyor, sohbet gönderilmiyor — ve kullanıcı
 * bunu "belirtecim doldu" diye okumuyordu. Bugüne kadar bunu söyleyen tek
 * yer ana sayfadaki katalog şeridiydi ve yalnız ORADA görünüyordu.
 *
 * ⚠️ **İKİNCİ BİR KART İCAT EDİLMEDİ**: `UpdateToast` — aynı koyu yüzey,
 * aynı köşe, maskot `sleeping` ("Hareketler yavaşlar, gözler kapanır",
 * durum tablosunun kendi satırı; uydurulmadı).
 *
 * ── NE ZAMAN SORULUR ───────────────────────────────────────────────────
 *
 * Yoklama UCUZ (`probeSession`, `forceRefresh` yok): erişim belirteci
 * geçerliyken ağa hiç çıkmıyor. Üç tetik:
 *
 * 1. **MSAL'ın kendi başarısızlık olayı** — uygulamanın HERHANGİ bir yerinde
 *    sessiz belirteç alımı `interaction_required` ile düşünce. Bozulmanın
 *    yakalandığı ilk an budur. ⚠️ Olay tek başına HÜKÜM DEĞİL: onaysız bir
 *    kapsam (ör. `People.Read`) da aynı olayı üretir; hüküm HER ZAMAN
 *    girişin kendi kapsamıyla yapılan yoklamadan gelir.
 * 2. **Hareket ve rota değişimi** — bir dakikalık frenle.
 * 3. **Zemin yoklaması** — beş dakikada bir, hiç kıpırdamayan sekme için.
 *
 * ⚠️ **"SONRA" KARTI SUSTURUR, SONSUZA KADAR DEĞİL.** Ölü bir oturumla çalışmak
 * mümkün değil; kart on dakika sonra, bir sonraki yoklamada yeniden çıkar.
 */
const ACTIVITY_COOLDOWN_MS = 60 * 1000
const FORCED_FLOOR_MS = 10 * 1000
const PERIOD_MS = 5 * 60 * 1000
const SNOOZE_MS = 10 * 60 * 1000
const TOAST_ID = "session-expired"

export default function SessionWatch() {
  const { t } = useLocale()
  const location = useLocation()
  const [expired, setExpired] = useState(false)
  const lastCheckRef = useRef(0)
  const busyRef = useRef(false)
  const snoozedUntilRef = useRef(0)
  const expiredRef = useRef(false)

  const check = useCallback(async (force = false) => {
    // Bir kez ölü bulunduysa yeniden sormak anlamsız: oturum kendi kendine
    // dirilmez ve kartın durumu zaten doğru.
    if (expiredRef.current || busyRef.current) return
    const now = Date.now()
    // Zorlanan yoklama (MSAL olayı, zemin turu) bile 10 sn'lik bir tabanı
    // aşamaz: onaysız bir kapsamı her istekte deneyen bir yüzey saniyede
    // birkaç olay üretebiliyor.
    if (now - lastCheckRef.current < (force ? FORCED_FLOOR_MS : ACTIVITY_COOLDOWN_MS)) return
    lastCheckRef.current = now
    busyRef.current = true
    try {
      const alive = await probeSession(msalInstance)
      if (!alive) {
        expiredRef.current = true
        setExpired(true)
      }
    } finally {
      busyRef.current = false
    }
  }, [])

  // MSAL olayı + hareket + sekmeye dönüş + zemin yoklaması.
  useEffect(() => {
    const cbId = msalInstance.addEventCallback((ev) => {
      if (ev.eventType === EventType.ACQUIRE_TOKEN_FAILURE && isInteractionRequired(ev.error)) {
        check(true)
      }
    })
    const opts = { capture: true, passive: true }
    const onActivity = () => check()
    const onVisible = () => {
      if (!document.hidden) check()
    }
    for (const ev of ["pointerdown", "keydown"]) document.addEventListener(ev, onActivity, opts)
    document.addEventListener("visibilitychange", onVisible)
    const id = setInterval(() => check(true), PERIOD_MS)
    return () => {
      if (cbId) msalInstance.removeEventCallback(cbId)
      for (const ev of ["pointerdown", "keydown"]) document.removeEventListener(ev, onActivity, opts)
      document.removeEventListener("visibilitychange", onVisible)
      clearInterval(id)
    }
  }, [check])

  // Rota değişimi aynı frenden geçer.
  useEffect(() => {
    check()
  }, [check, location.pathname])

  // Zemin yoklaması "Sonra"dan sonra kartı yeniden getirir — yalnız erteleme
  // süresi dolmuşsa.
  const [tick, setTick] = useState(0)
  useEffect(() => {
    if (!expired) return
    const id = setInterval(() => setTick((n) => n + 1), SNOOZE_MS)
    return () => clearInterval(id)
  }, [expired])

  // Aynı `id` ile yeniden çağrı kartı YERİNDE tazeler (dil değişimi), üst
  // üste yığmaz.
  useEffect(() => {
    if (!expired || Date.now() < snoozedUntilRef.current) return
    toast.custom(
      (id) => (
        <UpdateToast
          mascotState="sleeping"
          title={t("session.expired.title")}
          body={t("session.expired.body")}
          note={t("session.expired.note")}
          actionLabel={t("session.expired.action")}
          laterLabel={t("session.expired.later")}
          onUpdate={() => {
            toast.dismiss(id)
            reenterSession(msalInstance)
          }}
          onDismiss={() => {
            toast.dismiss(id)
            snoozedUntilRef.current = Date.now() + SNOOZE_MS
          }}
        />
      ),
      {
        id: TOAST_ID,
        unstyled: true,
        position: "bottom-right",
        // ⚠️ KENDİLİĞİNDEN KAPANMAZ: kaçırılan bir "oturumun bitti" uyarısı,
        // kullanıcıyı çalışmayan bir ekranla baş başa bırakır.
        duration: Infinity,
      },
    )
  }, [expired, tick, t])

  return null
}
