import { PERSONAL_STORAGE } from "@/lib/sessionCache"

export type Span = [number, number]

const KEY = PERSONAL_STORAGE.kadranFocusSkip.key

export function readFocusSkips(day: number): Span[] {
  try {
    const v = JSON.parse(window.localStorage.getItem(KEY) ?? "null")
    return v?.day === day && Array.isArray(v.spans) ? v.spans : []
  } catch {
    return []
  }
}

export function writeFocusSkips(day: number, spans: Span[]): void {
  try {
    if (spans.length) window.localStorage.setItem(KEY, JSON.stringify({ day, spans }))
    else window.localStorage.removeItem(KEY)
  } catch {
  }
}

export const isSkipped = (spans: Span[], start: number, end: number): boolean =>
  spans.some(([s, e]) => start < e && s < end)
