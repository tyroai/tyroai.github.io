import { useCallback, useEffect, useMemo, useState } from "react"
import { useUrlCommand } from "@/hooks/useUrlCommand"
import { stepCursor, toWeekday } from "../lib/planDay"
import { monthSpan, weekSpan } from "../lib/planWeekend"

// Takvim'deki kısayollar (D/W/M) ve Türkçe karşılıkları (Gün, Hafta, Ay).
const SCOPE_KEYS = { d: "day", g: "day", w: "week", h: "week", m: "month", a: "month" }
const isDayKey = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v)

/** Kısayol yazı alanında, açık menüde ya da pencerede çalışmaz. */
function typing(target) {
  if (!(target instanceof Element)) return false
  return Boolean(
    target.closest(
      "input, textarea, select, [contenteditable='true'], [role='menu'], [role='dialog']",
    ),
  )
}

/**
 * Sayfanın konumu: kapsam (gün · hafta · ay) ve seçili gün. `null` imleç = bugün (hafta sonundaysa
 * gelecek Pazartesi); elle seçilen gün hafta sonu olabilir (kaydı olan Cumartesi). `span`: okunan
 * günler (hafta Pzt–Paz, ay tamamı). `?day=YYYY-AA-GG` başka yerden o günü açar; klavyede ← →
 * dönem, T bugün, D/G gün, W/H hafta, M/A ay.
 */
export function usePlanCursor(today) {
  const [scope, setScope] = useState("week")
  const [cursor, setCursor] = useState(null)
  const day = useMemo(() => (cursor ? cursor : toWeekday(today)), [cursor, today])
  const span = useMemo(() => (scope === "month" ? monthSpan(day) : weekSpan(day)), [scope, day])
  const shift = useCallback((dir) => setCursor(stepCursor(day, scope, dir)), [day, scope])
  const goToday = useCallback(() => setCursor(null), [])
  const pickDay = useCallback((key) => setCursor(new Date(`${key}T00:00:00`)), [])
  // Ay ızgarasında güne basınca o günün ayrıntısına inilir.
  const openDay = useCallback(
    (key) => {
      pickDay(key)
      setScope("day")
    },
    [pickDay],
  )
  useUrlCommand("day", isDayKey, pickDay)

  useEffect(() => {
    const onKey = (e) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || typing(e.target)) return
      const key = e.key.toLowerCase()
      if (e.key === "ArrowLeft") shift(-1)
      else if (e.key === "ArrowRight") shift(1)
      else if (key === "t") goToday()
      else if (SCOPE_KEYS[key]) setScope(SCOPE_KEYS[key])
      else return
      e.preventDefault()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [shift, goToday])

  return { scope, setScope, day, span, shift, goToday, pickDay, openDay }
}
