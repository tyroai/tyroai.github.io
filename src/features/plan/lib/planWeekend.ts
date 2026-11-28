import { addDays, startOfDay } from "@/lib/leaveDays"
import { localDayKey } from "@/lib/todo"
import { holidayOf, ownEvents, type PlanEvent, type PlanTask } from "./planDay"

/**
 * Hafta sonu (Takvim'in kuralı, katlama anahtarı yok): Cumartesi ve Pazar hep okunur, ekranda yalnız
 * o gün bir kayıt varsa görünür — kayıt kaçmaz, boş hafta sonu yer kaplamaz. Hafta sonunu açanlar:
 * saatli toplantı/odak, o gün teslim görev, resmî tatil, kutlama ve TEK günlük tüm gün kaydı. Çok
 * günlü izin ve ofis dışı aralıkları (Cuma–Pazartesi) açmaz: hafta sonunda bir iş değil.
 */
export const isWeekend = (d: Date): boolean => d.getDay() === 0 || d.getDay() === 6

/** Haftanın yedi günü (Pazartesi–Pazar), `anchor`ın haftası. */
export function weekSpan(anchor: Date): Date[] {
  const d = startOfDay(anchor)
  const monday = addDays(d, d.getDay() === 0 ? -6 : 1 - d.getDay())
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i))
}

/** Ayın bütün günleri. */
export function monthSpan(anchor: Date): Date[] {
  const out: Date[] = []
  const d = new Date(anchor.getFullYear(), anchor.getMonth(), 1)
  while (d.getMonth() === anchor.getMonth()) {
    out.push(new Date(d))
    d.setDate(d.getDate() + 1)
  }
  return out
}

type Marked = { kind: string; firstKey: string; lastKey: string }

/** Hafta sonu gününde ekrana çıkaracak bir kayıt var mı. */
export function weekendHasContent(
  day: Date,
  events: readonly PlanEvent[],
  tasks: readonly PlanTask[],
  people: readonly Marked[] = [],
): boolean {
  const key = localDayKey(day)
  if (holidayOf(day)) return true
  if (tasks.some((x) => !x.done && x.dueKey === key)) return true
  if (people.some((p) => p.kind === "celebration" && p.firstKey <= key && p.lastKey >= key))
    return true
  const from = startOfDay(day).getTime()
  const to = addDays(startOfDay(day), 1).getTime()
  return ownEvents(events).some((e) => {
    if (e.start.getTime() >= to || e.end.getTime() - (e.isAllDay ? 1 : 0) < from) return false
    // Tüm gün kaydı yalnız tek günlükse (o güne ait bir şey) açar.
    return !e.isAllDay || e.end.getTime() - e.start.getTime() <= 86_400_000
  })
}

/**
 * Görünen günler: hafta içi hep; haftada kaydı olan hafta sonu günü. Ayda hafta sonlarından birinde
 * kayıt varsa ayın bütün günleri (yedi sütunlu ızgara bozulmasın), yoksa yalnız hafta içi.
 */
export function shownDays(
  span: readonly Date[],
  month: boolean,
  busy: (d: Date) => boolean,
): Date[] {
  const weekend = span.filter(isWeekend)
  if (month) return weekend.some(busy) ? [...span] : span.filter((d) => !isWeekend(d))
  return span.filter((d) => !isWeekend(d) || busy(d))
}
