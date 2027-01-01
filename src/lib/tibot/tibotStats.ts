import type { TicketList, TicketRow } from "./tibotApi"
import { buckets, isOverdue, statusKey } from "./tibotModel"

export interface TibotStats {
  onMe: { count: number; late: number; items: TicketRow[] }
  waiting: { count: number; needsMe: number; items: TicketRow[] }
  unclaimed: { count: number; items: TicketRow[] }
  week: { days: TicketRow[][]; total: number; today: number; busiest: number | null }
  lastWeek: number
}

const DAY = 24 * 60 * 60 * 1000

export function weekStart(now: number): number {
  const d = new Date(now)
  d.setHours(0, 0, 0, 0)
  const dow = (d.getDay() + 6) % 7
  return d.getTime() - dow * DAY
}

const lateFirst = (now: number) => (a: TicketRow, b: TicketRow) =>
  Number(isOverdue(b, now)) - Number(isOverdue(a, now))

export function tibotStats(
  list: TicketList | null | undefined,
  now: number = Date.now(),
): TibotStats {
  const views = Object.fromEntries(buckets(list, now).map((v) => [v.id, v]))
  const assigned = views.assigned
  const mine = views.mine
  const team = views.team

  const onMeItems = [...assigned.items].sort(lateFirst(now))
  const needsMe = mine.items.filter((r) => r.status === "waiting_for_customer")
  const waitingItems = [
    ...needsMe,
    ...mine.items.filter((r) => r.status !== "waiting_for_customer"),
  ]
  const unclaimed = team.items.filter((r) => statusKey(r) === "unclaimed").sort(lateFirst(now))

  const { week, lastWeek } = weekOf([assigned.items, team.items, mine.items], now)

  return {
    onMe: { count: assigned.count, late: assigned.overdue, items: onMeItems },
    waiting: { count: mine.count, needsMe: needsMe.length, items: waitingItems },
    unclaimed: { count: unclaimed.length, items: unclaimed },
    week,
    lastWeek,
  }
}

export function weekOf(
  lists: TicketRow[][],
  now: number = Date.now(),
): { week: TibotStats["week"]; lastWeek: number } {
  const all = new Map<string, TicketRow>()
  for (const list of lists) for (const r of list) all.set(r.requestId, r)
  const start = weekStart(now)
  const prev = start - 7 * DAY
  const days: TicketRow[][] = Array.from({ length: 7 }, () => [])
  let lastWeek = 0
  for (const r of all.values()) {
    const at = Date.parse(r.createdAt)
    if (Number.isNaN(at)) continue
    if (at >= start && at < start + 7 * DAY) days[Math.floor((at - start) / DAY)].push(r)
    else if (at >= prev && at < start) lastWeek += 1
  }
  const counts = days.map((d) => d.length)
  const total = counts.reduce((a, b) => a + b, 0)
  const max = Math.max(...counts)
  return {
    week: {
      days,
      total,
      today: Math.min(6, Math.floor((now - start) / DAY)),
      busiest: total ? counts.indexOf(max) : null,
    },
    lastWeek,
  }
}
