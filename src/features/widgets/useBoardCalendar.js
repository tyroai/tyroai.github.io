import { useMemo, useState } from "react"
import { useCalendarEvents } from "@/hooks/useCalendarEvents"
import { useLocale } from "@/hooks/useLocale"
import { defaultCalendarRange, startOfDay } from "@/lib/calendarRange"
import { meetingLoad } from "@/features/widgets/lib/meetingLoad"
import { readSharedCalendars } from "@/lib/sharedCalendars"
import { firstDayOfWeek } from "@/lib/weekStart"


const SNAPSHOT = { snapshot: true }

export function useBoardCalendar() {
  const [today] = useState(() => startOfDay(new Date()))
  const { rangeStart, rangeEnd } = useMemo(() => defaultCalendarRange(today), [today])
  const [people] = useState(readSharedCalendars)
  const cal = useCalendarEvents(rangeStart, rangeEnd, true, people, SNAPSHOT)
  return { cal, rangeStart, rangeEnd }
}

export function useMeetingLoad(events, now, rangeStart, rangeEnd) {
  const { locale } = useLocale()
  return useMemo(
    () => meetingLoad(events, new Date(now), rangeStart, firstDayOfWeek(locale), rangeEnd),
    [events, now, rangeStart, rangeEnd, locale],
  )
}
