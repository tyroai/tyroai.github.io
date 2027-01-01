import { useEffect, useMemo, useState } from "react"
import { useCalendarEvents } from "@/hooks/useCalendarEvents"
import { useIsAppAdmin } from "@/hooks/useAuthorizations"
import { defaultCalendarRange, startOfDay } from "@/lib/calendarRange"
import {
  STARTED_GRACE_MS,
  alertKey,
  alertPhase,
  hasNearAlert,
  nextAlert,
  previewEvent,
  readDismissed,
  writeDismissed,
} from "@/features/meeting-alert/lib/meetingAlert"
import { readSharedCalendars } from "@/lib/sharedCalendars"

const readPreviewAt = () => {
  const raw = new URLSearchParams(window.location.search).get("countdown")
  return raw == null ? null : Date.now() + (Number(raw) > 0 ? Number(raw) : 75) * 1000
}

const CALENDAR_KEEP_MS = 30 * 60_000

export function useMeetingAlert() {
  const [today] = useState(() => startOfDay(new Date()))
  const { rangeStart, rangeEnd } = useMemo(() => defaultCalendarRange(today), [today])
  const [people] = useState(readSharedCalendars)
  const cal = useCalendarEvents(rangeStart, rangeEnd, true, people)
  const refreshCal = cal.refresh
  useEffect(() => {
    if (!refreshCal) return undefined
    const id = setInterval(refreshCal, CALENDAR_KEEP_MS)
    return () => clearInterval(id)
  }, [refreshCal])

  const isAdmin = useIsAppAdmin() === true
  const [previewAt] = useState(readPreviewAt)
  const [now, setNow] = useState(() => Date.now())
  const preview =
    previewAt && (import.meta.env.DEV || isAdmin) && cal.status !== "loading"
      ? previewEvent(previewAt, cal.events, now)
      : null

  const near = Boolean(preview) || hasNearAlert(cal.events, now)
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), near ? 1000 : 20000)
    return () => clearInterval(id)
  }, [near])

  const [dismissed, setDismissed] = useState(readDismissed)
  const [minimized, setMinimized] = useState(null)

  const event =
    preview && now < +preview.start + STARTED_GRACE_MS
      ? preview
      : nextAlert(cal.events, now, dismissed)
  if (!event) return { event: null }

  const key = alertKey(event)
  const msLeft = +event.start - now
  const phase = alertPhase(msLeft)
  const cardOpen = !(minimized?.key === key && minimized.phase === phase)

  return {
    event,
    msLeft,
    phase,
    cardOpen,
    minimize: () => setMinimized({ key, phase }),
    expand: () => setMinimized(null),
    dismiss: () => {
      writeDismissed(key, +event.end + STARTED_GRACE_MS)
      setDismissed((d) => new Set([...d, key]))
    },
  }
}
