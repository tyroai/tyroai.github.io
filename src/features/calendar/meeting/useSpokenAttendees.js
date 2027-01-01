import { useEffect, useRef, useState } from "react"
import { resolveSpoken } from "@/lib/calendar/attendees"

const LATE_MS = 4000

export function useSpokenAttendees({
  spoken,
  settled,
  sources,
  value,
  text,
  onChange,
  onText,
  onOpen,
}) {
  const [late, setLate] = useState(false)
  const queue = useRef(null)
  const mine = useRef({ name: null, seen: false })

  useEffect(() => {
    if (!spoken.length) return undefined
    const id = setTimeout(() => setLate(true), LATE_MS)
    return () => clearTimeout(id)
  }, [spoken])

  const ready = spoken.length > 0 && (settled || late)
  useEffect(() => {
    if (!ready) return
    if (queue.current === null) {
      const { people, rest } = resolveSpoken(spoken, { picked: value, ...sources })
      queue.current = rest
      if (people.length) onChange([...value, ...people])
    }
    const slot = mine.current
    if (slot.name) {
      if (text === slot.name) slot.seen = true
      if (text === slot.name || !slot.seen) return
      mine.current = { name: null, seen: false }
    }
    if (!text.trim() && queue.current.length) {
      mine.current = { name: queue.current.shift(), seen: false }
      onText(mine.current.name)
      onOpen()
    }
  })
}
