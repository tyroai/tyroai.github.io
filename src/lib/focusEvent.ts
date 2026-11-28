// Odak bloğunun konusu (`widgets.focusWindow.subject`, dört dil): bloğu yazanın dilinde durur,
// o yüzden liste dil seçiminden bağımsız. Kategori yazılmıyor, konu tek ipucu.
const FOCUS_SUBJECTS = new Set(["odak zamanı", "focus time", "время для фокуса", "وقت التركيز"])

interface FocusLike {
  isAllDay?: boolean
  attendees?: readonly unknown[]
  subject?: string | null
}

/** Toplantı değil odak bloğu: bu konulardan biri, davetlisiz, saatli. */
export function isFocusEvent(e: FocusLike): boolean {
  if (e.isAllDay || (e.attendees?.length ?? 0) > 0) return false
  return FOCUS_SUBJECTS.has(
    String(e.subject ?? "")
      .trim()
      .toLocaleLowerCase("tr"),
  )
}
