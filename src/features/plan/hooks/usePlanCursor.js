import { useCallback, useEffect, useMemo, useState } from "react"
import { useUrlCommand } from "@/hooks/useUrlCommand"
import { stepCursor, toWeekday } from "../lib/planDay"
import { monthSpan, weekSpan } from "../lib/planWeekend"

const SCOPE_KEYS = { d: "day", g: "day", w: "week", h: "week", m: "month", a: "month" }
const isDayKey = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v)

function typing(target) {
  if (!(target instanceof Element)) return false
  return Boolean(
    target.closest(
      "input, textarea, select, [contenteditable='true'], [role='menu'], [role='dialog']",
    ),
  )
}

export function usePlanCursor(today) {
  const [scope, setScope] = useState("week")
  const [cursor, setCursor] = useState(null)
  const day = useMemo(() => (cursor ? cursor : toWeekday(today)), [cursor, today])
  const span = useMemo(() => (scope === "month" ? monthSpan(day) : weekSpan(day)), [scope, day])
  const shift = useCallback((dir) => setCursor(stepCursor(day, scope, dir)), [day, scope])
  const goToday = useCallback(() => setCursor(null), [])
  const pickDay = useCallback((key) => setCursor(new Date(`${key}T00:00:00`)), [])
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
