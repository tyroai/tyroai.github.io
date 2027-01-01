import { isWeekend } from "@/lib/brief"

const H = 3_600_000
export const ORB_MAX = 6
export const ORB_ROTATE_MS = 5000

const LOAD_MIN = 15 * 60
const LOAD_SOLO = 20 * 60
const LOAD_RISE = 1.25

export const heavyWeek = (week) =>
  Boolean(week) &&
  week.minutes >= LOAD_MIN &&
  (week.last > 0 ? week.minutes >= week.last * LOAD_RISE : week.minutes >= LOAD_SOLO)

export function orbSuggestions({
  now,
  events = [],
  free = null,
  trip = null,
  bridge = null,
  week = null,
  feed = 0,
  install = false,
}) {
  const date = new Date(now)
  const out = []
  const mine = events.filter((e) => !e.owner && !e.isAllDay && e.myResponse !== "declined")
  const soon = mine
    .filter((e) => e.start.getTime() > now && e.start.getTime() - now <= 2 * H)
    .sort((a, b) => a.start - b.start)[0]
  if (soon) out.push({ kind: "prepare", event: soon })
  const ended = mine
    .filter((e) => e.joinUrl && e.end.getTime() <= now && now - e.end.getTime() <= 3 * H)
    .sort((a, b) => b.end - a.end)[0]
  if (ended) out.push({ kind: "recap", event: ended })
  const weekend = isWeekend(date)
  const day = date.getDay()
  const hour = date.getHours()
  if (trip) out.push({ kind: "trip", trip })
  if (day >= 1 && day <= 4 && heavyWeek(week)) out.push({ kind: "load", ...week })
  if (!weekend && free) out.push({ kind: "focusFree", window: free })
  if (bridge) out.push({ kind: "bridge", bridge })
  if (weekend) out.push({ kind: "weekend" })
  else if (day === 1 && hour < 12) out.push({ kind: "weekPlan" })
  else if (day === 5 && hour >= 14) out.push({ kind: "weekWrap" })
  else if (hour < 11) out.push({ kind: "planDay" })
  else if (hour >= 17) out.push({ kind: "tomorrow" })
  if (feed >= 3) out.push({ kind: "feed", n: feed })
  const list = out.slice(0, ORB_MAX)
  if (install) list.unshift({ kind: "install" })
  return list
}

export function orbSlides(list, colleagues) {
  if (!colleagues) return list
  const [first, ...rest] = list
  return first?.kind === "install"
    ? [first, { kind: "colleagues" }, ...rest]
    : [{ kind: "colleagues" }, ...list]
}

export const isUrgent = (s) => s?.kind === "prepare" || s?.kind === "recap"
