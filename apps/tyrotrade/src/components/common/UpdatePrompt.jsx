import { useCallback, useEffect, useRef, useState } from "react"
import { useLocation } from "react-router-dom"
import { toast } from "sonner"
import { useRegisterSW } from "virtual:pwa-register/react"
import { useLocale } from "@/hooks/useLocale"
import { UpdateToast } from "./UpdateToast"
import { pageIsLatest } from "@/lib/pageBuild"

const PERIOD_MS = 60 * 60 * 1000
const ACTIVITY_COOLDOWN_MS = 2 * 60 * 1000

const RELOAD_FALLBACK_MS = 3000
const SILENT_TAKEOVER_MS = 10_000
let silentUntil = 0

export function UpdatePrompt() {
  const { t } = useLocale()
  const location = useLocation()
  const [registration, setRegistration] = useState(null)
  const lastCheckRef = useRef(0)
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onNeedReload() {
      if (Date.now() > silentUntil) window.location.reload()
    },
    onRegisteredSW(_url, reg) {
      if (reg) setRegistration(reg)
    },
    onRegisterError(error) {
      console.debug("[pwa] service worker registration failed:", error)
    },
  })

  useEffect(() => {
    if (!registration) return
    const check = (force = false) => {
      if (typeof navigator !== "undefined" && navigator.onLine === false) return
      const now = Date.now()
      if (!force && now - lastCheckRef.current < ACTIVITY_COOLDOWN_MS) return
      lastCheckRef.current = now
      registration.update().catch(() => {})
    }
    const opts = { capture: true, passive: true }
    const onActivity = () => check()
    const onVisible = () => {
      if (!document.hidden) check()
    }
    const onOnline = () => check(true)
    for (const ev of ["pointermove", "pointerdown", "keydown"]) {
      document.addEventListener(ev, onActivity, opts)
    }
    document.addEventListener("visibilitychange", onVisible)
    window.addEventListener("online", onOnline)
    const id = setInterval(() => check(true), PERIOD_MS)
    const onFound = () => {
      const sw = registration.installing
      sw?.addEventListener("statechange", () => {
        if (sw.state === "installed" && registration.waiting === sw && navigator.serviceWorker.controller) {
          setNeedRefresh(true)
        }
      })
    }
    registration.addEventListener("updatefound", onFound)
    return () => {
      registration.removeEventListener("updatefound", onFound)
      for (const ev of ["pointermove", "pointerdown", "keydown"]) {
        document.removeEventListener(ev, onActivity, opts)
      }
      document.removeEventListener("visibilitychange", onVisible)
      window.removeEventListener("online", onOnline)
      clearInterval(id)
    }
  }, [registration, setNeedRefresh])

  useEffect(() => {
    if (!registration || navigator.onLine === false) return
    const now = Date.now()
    if (now - lastCheckRef.current < ACTIVITY_COOLDOWN_MS) return
    lastCheckRef.current = now
    registration.update().catch(() => {})
  }, [registration, location.pathname])

  const apply = useCallback(() => {
    updateServiceWorker(true)
    window.setTimeout(() => window.location.reload(), RELOAD_FALLBACK_MS)
  }, [updateServiceWorker])

  useEffect(() => {
    if (!needRefresh) return undefined
    let cancelled = false
    const showCard = () => toast.custom(
      (id) => (
        <UpdateToast
          title={t("update.title")}
          body={t("update.body")}
          note={t("update.note")}
          actionLabel={t("update.action")}
          laterLabel={t("update.later")}
          onUpdate={apply}
          onDismiss={() => {
            toast.dismiss(id)
            setNeedRefresh(false)
          }}
        />
      ),
      {
        id: "app-update",
        unstyled: true,
        position: "bottom-right",
        duration: Infinity,
      },
    )
    pageIsLatest().then((latest) => {
      if (cancelled) return
      if (latest) {
        silentUntil = Date.now() + SILENT_TAKEOVER_MS
        setNeedRefresh(false)
        updateServiceWorker(true)
        return
      }
      showCard()
    })
    return () => {
      cancelled = true
    }
  }, [needRefresh, setNeedRefresh, updateServiceWorker, apply, t])

  return null
}
