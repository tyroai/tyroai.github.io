import { awayOn, type CalEvent } from "../lib/insight/shape"
import { meetingsLeftToday, type DayEvent } from "../lib/meetingsLeft"


export type MeetingLine<T> =
  { key: "now"; event: T } | { key: "imminent"; event: T } | { key: "soon"; event: T; mins: number }

const IMMINENT = 5
const SOON = 60

export function meetingLine<T extends DayEvent>(
  events: readonly T[] | null | undefined,
  now: number,
): MeetingLine<T> | null {
  const left = meetingsLeftToday(events, now)
  const current = left.find((e) => e.start.getTime() <= now)
  if (current) return { key: "now", event: current }
  const next = left[0]
  if (!next) return null
  const mins = Math.ceil((next.start.getTime() - now) / 60_000)
  if (mins <= IMMINENT) return { key: "imminent", event: next }
  if (mins <= SOON) return { key: "soon", event: next, mins }
  return null
}

export function shortTitle(title: string, max = 32): string {
  const s = title.trim().replace(/\s+/g, " ")
  if (s.length <= max) return s
  const cut = s.slice(0, max)
  const space = cut.lastIndexOf(" ")
  return `${(space > max * 0.6 ? cut.slice(0, space) : cut).replace(/[\s,.;:–-]+$/u, "")}…`
}

const LEAVE_HORIZON = 13

export type LeaveWhen = "tomorrow" | "weekday" | "nextWeek"

export function leaveAhead(
  events: readonly CalEvent[] | null | undefined,
  now: number,
): { date: Date; days: number; when: LeaveWhen } | null {
  const list = (events ?? []) as CalEvent[]
  const today = new Date(now)
  today.setHours(0, 0, 0, 0)
  if (!list.length || awayOn(list, today)) return null
  const nextMonday = new Date(today)
  nextMonday.setDate(today.getDate() + ((8 - today.getDay()) % 7 || 7))
  for (let i = 1; i <= LEAVE_HORIZON; i += 1) {
    const d = new Date(today)
    d.setDate(today.getDate() + i)
    if (d.getDay() === 0 || d.getDay() === 6 || !awayOn(list, d)) continue
    const when: LeaveWhen = i === 1 ? "tomorrow" : d < nextMonday ? "weekday" : "nextWeek"
    return { date: d, days: i, when }
  }
  return null
}
