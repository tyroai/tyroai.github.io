import { CalendarNarrate } from "./CalendarNarrate"
import { useCalendarNarrate } from "./useCalendarNarrate"

export function NarrateSlot({ target, kinds, onOpen, autoFocus = false }) {
  const nar = useCalendarNarrate({ target, kinds })
  if (!nar.enabled) return null
  return (
    <CalendarNarrate
      nar={nar}
      autoFocus={autoFocus}
      onOpen={(result) => {
        nar.setText("")
        onOpen(result)
      }}
      onDown={() => {}}
    />
  )
}
