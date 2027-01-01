import { SLOT_MIN, commonSlot } from "@/lib/commonTime"
import { addDays, startOfDay } from "@/lib/leaveDays"
import { attendeeType, isOptional } from "./attendeeKinds"
import { dayKey, keyToDay } from "./range"


export const DURATIONS = [15, 30, 45, 60]
export const DEFAULT_MINUTES = 30
export const SCHEDULE_DAYS = 5

const SLOT_MS = SLOT_MIN * 60_000
const pad = (n) => String(n).padStart(2, "0")
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function meetingSlot(
  day,
  { minute = null, now = new Date(), minutes = DEFAULT_MINUTES } = {},
) {
  let from = minute
  if (from == null) {
    const today = dayKey(now) === dayKey(day)
    const next = Math.ceil((now.getHours() * 60 + now.getMinutes() + 1) / 30) * 30
    from = today ? Math.min(next, 23 * 60) : 9 * 60
  }
  const start = new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, from)
  const end = new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, from + minutes)
  return { start, end }
}

export function toMinutes(hm) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(hm ?? "").trim())
  if (!m) return null
  const h = Number(m[1])
  const min = Number(m[2])
  return h > 23 || min > 59 ? null : h * 60 + min
}

export function toClock(minutes) {
  const m = Math.min(1439, Math.max(0, Math.round(minutes)))
  return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`
}

export function wallTime(date, hm) {
  const minutes = toMinutes(hm)
  if (!DATE_RE.test(String(date)) || minutes == null) return null
  const day = keyToDay(date)
  if (dayKey(day) !== date) return null
  return new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, minutes)
}

export const endAfter = (from, minutes) => toClock((toMinutes(from) ?? 0) + minutes)

export function minutesBetween(from, to) {
  const a = toMinutes(from)
  const b = toMinutes(to)
  return a == null || b == null || b <= a ? null : b - a
}

export function shiftEnd(from, to, nextFrom) {
  const length = minutesBetween(from, to)
  const next = toMinutes(nextFrom)
  return length == null || next == null ? to : toClock(next + length)
}

export function meetingTimes(
  day,
  { minute = null, now = new Date(), minutes = DEFAULT_MINUTES } = {},
) {
  const { start, end } = meetingSlot(day, { minute, now, minutes })
  const clock = (d) => toClock(d.getHours() * 60 + d.getMinutes())
  return {
    date: dayKey(start),
    from: clock(start),
    to: dayKey(end) === dayKey(start) ? clock(end) : "23:59",
  }
}

const PREFILL = ["title", "date", "from", "to", "teams", "where"]

export function initialMeeting(target, now = new Date()) {
  const base = {
    title: "",
    ...meetingTimes(target.day, { minute: target.minute, now }),
    people: [],
    draft: "",
    teams: true,
    where: "",
    note: "",
  }
  for (const key of PREFILL) if (target.initial?.[key] != null) base[key] = target.initial[key]
  return base
}

const unpicked = (text) => {
  const typed = String(text ?? "").trim()
  return typed && !EMAIL_RE.test(typed) ? "pick" : null
}

export function meetingErrors(v) {
  return {
    title: v.title.trim() ? null : "need",
    time: wallTime(v.date, v.from) && minutesBetween(v.from, v.to) ? null : "order",
    draft: unpicked(v.draft),
    draftOptional: unpicked(v.draftOptional),
  }
}

export function withDraft(people, draft, optional = false) {
  const text = String(draft ?? "").trim()
  const known = people.some((p) => p.address.toLowerCase() === text.toLowerCase())
  if (!EMAIL_RE.test(text) || known) return people
  return [
    ...people,
    optional ? { name: text, address: text, optional: true } : { name: text, address: text },
  ]
}

const attendeesOf = (v) => withDraft(withDraft(v.people, v.draft), v.draftOptional, true)

const localIso = (d) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:00`

export function transactionId(seed, v) {
  const who = attendeesOf(v).map((p) => [p.address.toLowerCase(), attendeeType(p)])
  const text = JSON.stringify([v.title, v.date, v.from, v.to, who, v.teams, v.where, v.note])
  let h = 5381
  for (const ch of text) h = ((h * 33) ^ ch.codePointAt(0)) >>> 0
  return `${seed}-${h.toString(36)}`
}

export function meetingPayload(v, zone, txId) {
  const body = {
    subject: v.title.trim(),
    start: { dateTime: localIso(wallTime(v.date, v.from)), timeZone: zone },
    end: { dateTime: localIso(wallTime(v.date, v.to)), timeZone: zone },
    attendees: attendeesOf(v)
      .filter((p) => p.address)
      .map((p) => ({
        emailAddress: { address: p.address, name: p.name || p.address },
        type: attendeeType(p),
      })),
  }
  if (v.teams) {
    body.isOnlineMeeting = true
    body.onlineMeetingProvider = "teamsForBusiness"
  }
  if (v.where.trim()) body.location = { displayName: v.where.trim() }
  if (v.note.trim()) body.body = { contentType: "text", content: v.note.trim() }
  if (txId) body.transactionId = txId
  return body
}

export function scheduleWindow(date) {
  const from = startOfDay(keyToDay(date))
  return { from: from.getTime(), to: addDays(from, SCHEDULE_DAYS).getTime() }
}

export function statusAt(p, from, startMs, endMs) {
  if (!p || p.error || !p.view) return "unknown"
  const a = Math.floor((startMs - from) / SLOT_MS)
  const b = Math.ceil((endMs - from) / SLOT_MS)
  if (a < 0 || b > p.view.length) return "unknown"
  const cells = p.view.slice(a, b)
  if (cells.includes("3")) return "oof"
  return /[12]/.test(cells) ? "busy" : "free"
}

export function firstCommon(schedules, from, after, minutes) {
  const need = Math.max(1, Math.ceil(minutes / SLOT_MIN))
  return commonSlot(schedules, from, need, after - 1)
}

const lower = (s) => String(s ?? "").toLowerCase()

export function availabilityOf(sched, people, me, { start, end, minutes, now }) {
  const byAddress = new Map(sched.schedules.map((s) => [s.address, s]))
  const addresses = [...new Set([lower(me), ...people.map((p) => lower(p.address))])].filter(
    Boolean,
  )
  const optional = new Set(people.filter(isOptional).map((p) => lower(p.address)))
  optional.delete(lower(me))
  const states = Object.fromEntries(
    addresses.map((a) => [a, statusAt(byAddress.get(a), sched.from, start, end)]),
  )
  const busy = addresses.filter((a) => states[a] === "busy" || states[a] === "oof")
  const unknown = addresses.filter((a) => states[a] === "unknown")
  const blocking = busy.filter((a) => !optional.has(a))
  const next = blocking.length
    ? firstCommon(
        sched.schedules.filter((s) => !optional.has(s.address)),
        sched.from,
        Math.max(start, now),
        minutes,
      )
    : null
  return { states, busy, unknown, blocking, next }
}
