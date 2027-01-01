const FOCUS_SUBJECTS = new Set(["odak zamanı", "focus time", "время для фокуса", "وقت التركيز"])

interface FocusLike {
  isAllDay?: boolean
  attendees?: readonly unknown[]
  subject?: string | null
}

export function isFocusEvent(e: FocusLike): boolean {
  if (e.isAllDay || (e.attendees?.length ?? 0) > 0) return false
  return FOCUS_SUBJECTS.has(
    String(e.subject ?? "")
      .trim()
      .toLocaleLowerCase("tr"),
  )
}
