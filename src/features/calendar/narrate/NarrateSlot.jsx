import { CalendarNarrate } from "./CalendarNarrate"
import { useCalendarNarrate } from "./useCalendarNarrate"

/**
 * Takvim'in Anlat'ı yuvada (`lib/widgetSlots` › "calendar-narrate"): Planlama aynı kutuyu ve
 * çipleri buradan açar, özellikler birbirini içe aktarmaz. `target`: `{ day, minute }` (cümlenin
 * yazmadığı günün varsayılanı), `kinds`: `{ leave, task }` kapı açık mı, `onOpen(sonuç)`: doğru
 * formu dolu açan çağıran; `autoFocus`: açılır kartta yazı kutusu odağı alır. Açınca kutu boşalır. Çözücü Türkçe: başka dilde hiçbir şey çizilmez.
 */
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
