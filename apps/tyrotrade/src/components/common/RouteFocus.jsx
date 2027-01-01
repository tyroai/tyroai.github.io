import { useEffect, useRef } from "react"
import { useLocation } from "react-router-dom"
import { useLocale } from "@/hooks/useLocale"

export function RouteFocus({ targetRef, label }) {
  const { pathname } = useLocation()
  const { t } = useLocale()
  const first = useRef(true)
  const announceRef = useRef(null)

  const page = pathname.split("/")[1] ?? ""
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    targetRef.current?.focus({ preventScroll: true })
    if (announceRef.current) {
      announceRef.current.textContent = ""
      announceRef.current.textContent = t("a11y.routeChanged").replace("{page}", label || pathname)
    }
  }, [page, targetRef, label, t])

  return <span ref={announceRef} aria-live="polite" aria-atomic="true" className="sr-only" />
}
