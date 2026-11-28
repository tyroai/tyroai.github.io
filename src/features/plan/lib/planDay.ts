import { addDays, startOfDay } from "@/lib/leaveDays"
import { isFocusEvent } from "@/lib/focusEvent"
import { busyBlocks, workday } from "@/lib/focusWindow"
import { TR_HOLIDAYS } from "@/lib/holidays"
import { localDayKey } from "@/lib/todo"

/** Planlama sayfasının saf hesapları: hafta günleri, günün yükü, günün listesi, yer bekleyenler. */

export interface PlanEvent {
  id: string
  subject: string
  start: Date
  end: Date
  isAllDay: boolean
  owner?: unknown
  myResponse?: string
  showAs?: string | null
  attendees?: readonly unknown[]
  isOnlineMeeting?: boolean
  joinUrl?: string | null
  location?: string
}

export interface PlanTask {
  id: string
  listId: string
  title: string
  done: boolean
  dueKey: string | null
  importance: "high" | "normal" | "low"
  pending?: boolean
  /** Oluşturulma anı (ISO); bugün eklenen görev önerilerde öne alınır. */
  createdAt?: string
}

export type SlotKind = "" | "m" | "h" | "f"

export interface DayLoad {
  /** Mesai içindeki dolu dakika (örtüşenler birleşik). */
  minutes: number
  /** Saatli etkinlik sayısı (toplantı + odak). */
  count: number
  /** Tüm gün "ofis dışı" kaydı: izinli gün. */
  off: boolean
}

export type PlanItem =
  | { kind: "allDay" | "meeting" | "focus"; id: string; title: string; event: PlanEvent }
  | { kind: "task"; id: string; title: string; task: PlanTask }

/** Hafta içi beş gün. Hafta sonundaysa gelecek hafta: geçmiş boş hafta açılmasın. */
export function weekDays(anchor: Date): Date[] {
  const d = startOfDay(anchor)
  const dow = d.getDay()
  const monday = dow === 6 ? addDays(d, 2) : dow === 0 ? addDays(d, 1) : addDays(d, 1 - dow)
  return [0, 1, 2, 3, 4].map((i) => addDays(monday, i))
}

export type PlanScope = "day" | "week" | "month"

/** Ayın hafta içi günleri (1'inden sonuna). */
export function monthDays(anchor: Date): Date[] {
  const out: Date[] = []
  const d = new Date(anchor.getFullYear(), anchor.getMonth(), 1)
  while (d.getMonth() === anchor.getMonth()) {
    if (d.getDay() !== 0 && d.getDay() !== 6) out.push(new Date(d))
    d.setDate(d.getDate() + 1)
  }
  return out
}

/** Hafta sonuna denk gelen günü gelecek Pazartesi'ye çeker. */
export function toWeekday(date: Date): Date {
  const d = startOfDay(date)
  return d.getDay() === 6 ? addDays(d, 2) : d.getDay() === 0 ? addDays(d, 1) : d
}

/** Gezgin: gün görünümünde bir iş günü, haftada yedi gün, ayda bir ay (ayın ilk iş günü). */
export function stepCursor(day: Date, scope: PlanScope, dir: 1 | -1): Date {
  if (scope === "week") return addDays(day, dir * 7)
  if (scope === "month") return toWeekday(new Date(day.getFullYear(), day.getMonth() + dir, 1))
  let d = addDays(day, dir)
  while (d.getDay() === 0 || d.getDay() === 6) d = addDays(d, dir)
  return d
}

/** Sayfa açılınca seçili gün: hafta içiyse bugün, değilse haftanın ilk günü. */
export function defaultDay(today: Date, days: readonly Date[]): Date {
  const key = localDayKey(today)
  return days.find((d) => localDayKey(d) === key) ?? days[0]
}

/** Günün resmî tatili (ya da yarım günlük arifesi): `{ key, eve }` veya `null`. */
export function holidayOf(day: Date): { key: string; eve: boolean } | null {
  const key = localDayKey(day)
  for (const h of TR_HOLIDAYS) {
    if (h.eve === key) return { key: h.key, eve: true }
    const first = new Date(`${h.start}T00:00:00`)
    const last = addDays(first, h.days - 1)
    if (key >= h.start && key <= localDayKey(last)) return { key: h.key, eve: false }
  }
  return null
}

/** Kendi takvimim, reddetmediklerim. */
export const ownEvents = (events: readonly PlanEvent[]): PlanEvent[] =>
  events.filter((e) => !e.owner && e.myResponse !== "declined")

function coversDay(e: PlanEvent, day: Date): boolean {
  const from = startOfDay(day).getTime()
  const to = addDays(startOfDay(day), 1).getTime()
  // Tüm gün etkinliğin bitişi dışlayıcı (ertesi 00:00).
  return e.start.getTime() < to && e.end.getTime() - (e.isAllDay ? 1 : 0) >= from
}

export function dayLoad(events: readonly PlanEvent[], day: Date): DayLoad {
  const mine = ownEvents(events).filter((e) => coversDay(e, day))
  const timed = mine.filter((e) => !e.isAllDay && e.showAs !== "free")
  const minutes = busyBlocks(timed, day).reduce(
    (sum: number, b: { start: Date; end: Date }) =>
      sum + Math.round((b.end.getTime() - b.start.getTime()) / 60_000),
    0,
  )
  return {
    minutes,
    count: timed.length,
    off: mine.some((e) => e.isAllDay && e.showAs === "oof"),
  }
}

/**
 * Mesaiyi `count` eşit dilime böler; her dilim boş, toplantı (`m`), kısmen dolu (`h`) ya da odak
 * (`f`). Toplantı odağı ezer: aynı dilimde ikisi varsa dilim toplantıdır.
 */
export function daySlots(events: readonly PlanEvent[], day: Date, count: number): SlotKind[] {
  const { start, end } = workday(day)
  const step = (end.getTime() - start.getTime()) / count
  const timed = ownEvents(events).filter((e) => !e.isAllDay && e.showAs !== "free")
  return Array.from({ length: count }, (_, i) => {
    const from = start.getTime() + i * step
    const to = from + step
    let meeting = 0
    let focus = 0
    for (const e of timed) {
      const overlap = Math.min(to, e.end.getTime()) - Math.max(from, e.start.getTime())
      if (overlap <= 0) continue
      if (isFocusEvent(e)) focus = Math.max(focus, overlap)
      else meeting = Math.max(meeting, overlap)
    }
    if (meeting >= step / 2) return "m"
    if (meeting > 0) return "h"
    return focus > 0 ? "f" : ""
  })
}

/** Şimdinin düştüğü dilim; mesai dışında ya da başka gündeyse -1. */
export function nowSlot(now: Date, day: Date, count: number): number {
  const { start, end } = workday(day)
  const t = now.getTime()
  if (t < start.getTime() || t >= end.getTime()) return -1
  return Math.floor(((t - start.getTime()) / (end.getTime() - start.getTime())) * count)
}

/** Günün listesi: önce tüm gün, sonra saat sırası, sonda o gün teslim görevler. */
export function dayItems(
  events: readonly PlanEvent[],
  tasks: readonly PlanTask[],
  day: Date,
): PlanItem[] {
  const key = localDayKey(day)
  const mine = ownEvents(events).filter((e) => coversDay(e, day))
  const allDay: PlanItem[] = mine
    .filter((e) => e.isAllDay)
    .map((e) => ({ kind: "allDay", id: e.id, title: e.subject, event: e }))
  const timed: PlanItem[] = mine
    .filter((e) => !e.isAllDay)
    .sort((a, b) => a.start.getTime() - b.start.getTime())
    .map((e) => ({
      kind: isFocusEvent(e) ? "focus" : "meeting",
      id: e.id,
      title: e.subject,
      event: e,
    }))
  const due: PlanItem[] = tasks
    .filter((x) => !x.done && x.dueKey === key)
    .sort(byImportance)
    .map((x) => ({ kind: "task", id: x.id, title: x.title, task: x }))
  return [...allDay, ...timed, ...due]
}

const RANK = { high: 0, normal: 1, low: 2 } as const
const byImportance = (a: PlanTask, b: PlanTask) => RANK[a.importance] - RANK[b.importance]

/**
 * Yer bekleyenler: bitmemiş, günü olmayan ya da günü geçmiş görevler. Geciken önce (en eski başta),
 * sonra önem.
 */
export function waitingTasks(tasks: readonly PlanTask[], today: Date): PlanTask[] {
  const key = localDayKey(today)
  return tasks
    .filter((x) => !x.done && !x.pending && (!x.dueKey || x.dueKey < key))
    .sort((a, b) => {
      if (a.dueKey && b.dueKey) return a.dueKey.localeCompare(b.dueKey) || byImportance(a, b)
      if (a.dueKey || b.dueKey) return a.dueKey ? -1 : 1
      return byImportance(a, b)
    })
}

/**
 * Öneri sırası (takvimde saat önerilecek görevler): bugün eklenenler en başta; sonra son günü
 * aralığın içinde olanlar (yakın olan önce), günü geçmişler (en eski önce), en sonda tarihsizler.
 * `lastKey`: aralığın son günü — daha ileri tarihli görev henüz önerilmez.
 */
export function suggestQueue(tasks: readonly PlanTask[], today: Date, lastKey: string): PlanTask[] {
  const todayKey = localDayKey(today)
  const fresh = (x: PlanTask) => {
    if (!x.createdAt) return false
    const made = new Date(x.createdAt)
    return !Number.isNaN(made.getTime()) && localDayKey(made) === todayKey
  }
  const group = (x: PlanTask) => (fresh(x) ? 0 : !x.dueKey ? 3 : x.dueKey < todayKey ? 2 : 1)
  return tasks
    .filter((x) => !x.done && !x.pending && (!x.dueKey || x.dueKey <= lastKey))
    .sort(
      (a, b) =>
        group(a) - group(b) ||
        (a.dueKey ?? "9").localeCompare(b.dueKey ?? "9") ||
        byImportance(a, b) ||
        (b.createdAt ?? "").localeCompare(a.createdAt ?? ""),
    )
}

/** En dolu günün sırası; hafta boşsa -1. */
export function busiestDay(loads: readonly DayLoad[]): number {
  let best = -1
  loads.forEach((l, i) => {
    if (l.minutes > 0 && (best === -1 || l.minutes > loads[best].minutes)) best = i
  })
  return best
}

export interface WeekStats {
  meetings: number
  meetingMinutes: number
  focusBlocks: number
  focusMinutes: number
  tasksDue: number
  tasksLate: number
  offDays: number
}

/** Haftanın kısa özeti (TYRO paneli): toplantı ve odak yükü, haftada teslim ve gecikmiş görevler, izinli gün. */
export function weekStats(
  events: readonly PlanEvent[],
  tasks: readonly PlanTask[],
  days: readonly Date[],
  today: Date,
): WeekStats {
  const keys = new Set(days.map((d) => localDayKey(d)))
  const todayKey = localDayKey(today)
  const timed = ownEvents(events).filter(
    (e) => !e.isAllDay && e.showAs !== "free" && keys.has(localDayKey(e.start)),
  )
  const minutes = (list: PlanEvent[]) =>
    list.reduce((sum, e) => sum + Math.round((e.end.getTime() - e.start.getTime()) / 60_000), 0)
  const focus = timed.filter((e) => isFocusEvent(e))
  const meetings = timed.filter((e) => !isFocusEvent(e))
  const open = tasks.filter((x) => !x.done && !x.pending)
  return {
    meetings: meetings.length,
    meetingMinutes: minutes(meetings),
    focusBlocks: focus.length,
    focusMinutes: minutes(focus),
    tasksDue: open.filter((x) => x.dueKey && keys.has(x.dueKey)).length,
    tasksLate: open.filter((x) => x.dueKey && x.dueKey < todayKey).length,
    offDays: days.filter((d) => dayLoad(events, d).off).length,
  }
}
