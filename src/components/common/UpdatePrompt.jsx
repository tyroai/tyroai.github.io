import { useCallback, useEffect, useRef, useState } from "react"
import { useLocation } from "react-router-dom"
import { useRegisterSW } from "virtual:pwa-register/react"
import { toast } from "sonner"
import { useLocale } from "@/hooks/useLocale"
import { useReleaseNotes } from "./update/useReleaseNotes"
import { isAsleep } from "@/lib/sleepMode"

const TOAST_ID = "tyro-update-ready"
let cardLoad = null
function loadUpdateCard() {
  cardLoad ??= import("./update/UpdateCard")
    .then((m) => m.UpdateCard)
    .catch((err) => {
      cardLoad = null
      throw err
    })
  return cardLoad
}
const WARM_MS = 4000

function runsLatest(release) {
  const own = import.meta.env.TYRO_BUILD?.sha
  return Boolean(own && release?.sha?.startsWith(own))
}

const IDLE_CHECK_MS = 60 * 60 * 1000
const ACTIVITY_COOLDOWN_MS = 2 * 60 * 1000
const RELOAD_FALLBACK_MS = 3000
const SNOOZE_MS = 2 * 60 * 60 * 1000

export function UpdatePrompt() {
  const { t } = useLocale()
  const location = useLocation()
  const [registration, setRegistration] = useState(null)
  const lastCheckRef = useRef(0)
  const snoozeRef = useRef(0)

  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, reg) {
      if (reg) setRegistration(reg)
    },
  })
  const release = useReleaseNotes(needRefresh)

  useEffect(() => {
    if (!registration) return undefined

    const check = (force = false) => {
      if (navigator.onLine === false) return
      const now = Date.now()
      if (!force && now - lastCheckRef.current < ACTIVITY_COOLDOWN_MS) return
      lastCheckRef.current = now
      registration.update().catch(() => {})
    }

    const onActivity = () => check()
    const onVisible = () => {
      if (document.visibilityState === "visible") check()
    }
    document.addEventListener("pointerdown", onActivity, { capture: true, passive: true })
    document.addEventListener("keydown", onActivity, { capture: true, passive: true })
    document.addEventListener("visibilitychange", onVisible)
    const id = setInterval(() => !isAsleep() && check(true), IDLE_CHECK_MS)

    return () => {
      document.removeEventListener("pointerdown", onActivity, { capture: true })
      document.removeEventListener("keydown", onActivity, { capture: true })
      document.removeEventListener("visibilitychange", onVisible)
      clearInterval(id)
    }
  }, [registration])

  useEffect(() => {
    if (!registration || navigator.onLine === false) return
    const now = Date.now()
    if (now - lastCheckRef.current < ACTIVITY_COOLDOWN_MS) return
    lastCheckRef.current = now
    registration.update().catch(() => {})
  }, [registration, location.pathname])

  useEffect(() => () => clearTimeout(snoozeRef.current), [])

  const apply = useCallback(() => {
    updateServiceWorker(true)
    window.setTimeout(() => window.location.reload(), RELOAD_FALLBACK_MS)
  }, [updateServiceWorker])

  const later = useCallback(() => {
    toast.dismiss(TOAST_ID)
    setNeedRefresh(false)
    clearTimeout(snoozeRef.current)
    snoozeRef.current = window.setTimeout(() => setNeedRefresh(true), SNOOZE_MS)
  }, [setNeedRefresh])

  useEffect(() => {
    const idle = window.requestIdleCallback ?? ((fn) => window.setTimeout(fn, 0))
    const warm = window.setTimeout(
      () => idle(() => void loadUpdateCard().catch(() => {}), { timeout: 10_000 }),
      WARM_MS,
    )
    return () => window.clearTimeout(warm)
  }, [])

  useEffect(() => {
    if (!needRefresh || release === undefined) return undefined
    if (runsLatest(release)) {
      setNeedRefresh(false)
      return undefined
    }
    let alive = true
    const position = "bottom-center"
    loadUpdateCard()
      .then((UpdateCard) => {
        if (!alive) return
        toast.custom(() => <UpdateCard release={release} onApply={apply} onLater={later} />, {
          id: TOAST_ID,
          duration: Infinity,
          position,
          className: "update-toast",
        })
      })
      .catch(() => {
        if (!alive) return
        toast(t("update.title"), {
          id: TOAST_ID,
          description: t("update.safe"),
          duration: Infinity,
          position,
          action: { label: t("update.action"), onClick: apply },
          cancel: { label: t("update.later"), onClick: later },
        })
      })
    return () => {
      alive = false
    }
  }, [needRefresh, release, apply, later, t, setNeedRefresh])

  return null
}
