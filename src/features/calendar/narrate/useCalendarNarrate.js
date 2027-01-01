import { useDeferredValue, useMemo, useState } from "react"
import { useLocale } from "@/hooks/useLocale"
import { useToday } from "@/hooks/useToday"
import { narrateCalendar } from "@/features/calendar/lib/narrate/calendarIntent"

export function useCalendarNarrate({ target, kinds }) {
  const { locale } = useLocale()
  const today = useToday()
  const [text, setText] = useState("")
  const deferred = useDeferredValue(text)
  const { day, minute } = target
  const { leave, task } = kinds
  const result = useMemo(
    () => narrateCalendar(deferred, { today, target: { day, minute }, kinds: { leave, task } }),
    [deferred, today, day, minute, leave, task],
  )
  return { text, setText, result, enabled: locale === "tr", typing: text.trim() !== "" }
}
