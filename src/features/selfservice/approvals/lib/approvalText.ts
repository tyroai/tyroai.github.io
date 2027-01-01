import { countText, day, range } from "../../kinds"
import type { Approval } from "@/lib/approvals/types"

export { headline, waitText } from "@/lib/approvals/brief"

type T = (key: string, vars?: Record<string, unknown>) => string

const date = (v: string | null | undefined) => (v ? new Date(v) : null)

/** Belgenin kısa tarifi: izinde tür ve tarih aralığı, masrafta kalem sayısı, avansta amaç. */
export function docLine(item: Approval, t: T, locale: string): string {
  const s = item.summary
  const parts: string[] = [item.document]
  if (s?.start) parts.push(range(date(s.start), date(s.end), locale))
  if (s?.lines?.length) parts.push(countText(t, locale, "approvals.lines", s.lines.length))
  return parts.filter(Boolean).join(" · ")
}

/** Ayrıntıdaki tarih (yıl dahil) ve saat. */
export function when(d: Date | null, locale: string): string {
  if (!d) return "—"
  const time = d.toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" })
  return `${day(d, locale)} · ${time}`
}
