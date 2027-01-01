import { useCallback, useEffect, useRef, useState } from "react"
import { useLocation } from "react-router-dom"
import { EventType } from "@azure/msal-browser"
import { toast } from "sonner"
import { useLocale } from "@/hooks/useLocale"
import { msalInstance } from "@/lib/msal"
import { isInteractionRequired, probeSession, reenterSession } from "@/lib/sessionExpiry"
import { UpdateToast } from "./UpdateToast"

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
    if (expiredRef.current || busyRef.current) return
    const now = Date.now()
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

  useEffect(() => {
    check()
  }, [check, location.pathname])

  const [tick, setTick] = useState(0)
  useEffect(() => {
    if (!expired) return
    const id = setInterval(() => setTick((n) => n + 1), SNOOZE_MS)
    return () => clearInterval(id)
  }, [expired])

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
        duration: Infinity,
      },
    )
  }, [expired, tick, t])

  return null
}
