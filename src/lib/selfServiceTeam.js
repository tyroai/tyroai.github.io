import { addDays, dayDiff, isWeekend, startOfDay } from "@/lib/leaveDays"
import { leaveReport } from "@/lib/selfServiceReport"
import { isAbsence, isPayrollRecord, leaveTypeName } from "@/lib/selfServiceNames"
import { isLive } from "@/lib/selfServiceStatus"
import { isPartial, visibleLeaves } from "@/lib/selfServiceTeamPrivacy"
import { memberKey } from "@/lib/selfServiceTeamQuery"
import { isReport, isSelf, RELATION, relationOf, seesAll } from "@/lib/teamCircle"


const endOf = (r) => r.end ?? r.start
const valid = (leaves) => (leaves ?? []).filter((r) => r.start && isLive(r) && !isPayrollRecord(r))

export { isPartial }

const absences = (leaves) => valid(leaves).filter((r) => isAbsence(r) && !isPartial(r))

export const isPendingLeave = (r) => r?.statusKind === "pending"

const taken = (leaves) => absences(leaves).filter((r) => !isPendingLeave(r))

export const overlaps = (r, from, to) => r.start <= to && endOf(r) >= from

export function weekStart(date) {
  const day = startOfDay(date)
  return addDays(day, -((day.getDay() + 6) % 7))
}

export function leaveFrom(now = new Date()) {
  const jan1 = new Date(now.getFullYear(), 0, 1)
  const monday = weekStart(now)
  const d = monday < jan1 ? monday : jan1
  const pad = (n) => String(n).padStart(2, "0")
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function memberStatus(leaves, now = new Date()) {
  const today = startOfDay(now)
  const list = absences(leaves)
  const current = taken(leaves).find((r) => overlaps(r, today, today)) ?? null
  const pendingNow = current
    ? null
    : (list.find((r) => isPendingLeave(r) && overlaps(r, today, today)) ?? null)
  const next = list.filter((r) => r.start > today).sort((a, b) => a.start - b.start)[0] ?? null
  return { current, until: current ? endOf(current) : null, next, pendingNow }
}

export function teamSummary(members, now = new Date()) {
  const today = startOfDay(now)
  const from = weekStart(today)
  const to = addDays(from, 6)
  const todayKeys = []
  const weekKeys = []
  for (const m of members ?? []) {
    const list = taken(m.leaves)
    if (list.some((r) => overlaps(r, today, today))) todayKeys.push(m.key)
    if (list.some((r) => overlaps(r, from, to))) weekKeys.push(m.key)
  }
  return {
    size: members?.length ?? 0,
    today: todayKeys.length,
    thisWeek: weekKeys.length,
    todayKeys,
    weekKeys,
    week: { from, to },
  }
}

const index = (first, date) => dayDiff(first, date)

export function teamTimeline(members, now = new Date(), { weeks = 6, start = "today" } = {}) {
  const today = startOfDay(now)
  const first =
    start instanceof Date ? startOfDay(start) : start === "week" ? weekStart(today) : today
  const n = weeks * 7
  const days = Array.from({ length: n }, (_, i) => {
    const date = addDays(first, i)
    return {
      date,
      weekend: isWeekend(date),
      today: date.getTime() === today.getTime(),
      past: date < today,
    }
  })
  const weekStarts = days
    .map((d, i) => ({ index: i, date: d.date }))
    .filter((d) => d.index === 0 || d.date.getDay() === 1)
  const last = days[n - 1].date
  const rows = (members ?? []).map((m) => ({
    key: m.key,
    segments: valid(m.leaves)
      .filter((r) => overlaps(r, first, last))
      .sort((a, b) => a.start - b.start)
      .map((r) => ({
        from: Math.max(0, index(first, r.start)),
        to: Math.min(n - 1, index(first, endOf(r))),
        record: r,
        absence: isAbsence(r),
        partial: isPartial(r),
      })),
  }))
  return { days, weekStarts, rows }
}

export function upcomingLeaves(
  members,
  now = new Date(),
  { weeks = 6, from = null, to = null } = {},
) {
  const today = startOfDay(now)
  const first = from ? startOfDay(from) : today
  const last = to ? startOfDay(to) : addDays(first, weeks * 7 - 1)
  const out = []
  for (const m of members ?? [])
    for (const r of valid(m.leaves))
      if (overlaps(r, first, last))
        out.push({
          key: m.key,
          record: r,
          current: overlaps(r, today, today),
          absence: isAbsence(r),
          partial: isPartial(r),
        })
  return out.sort((a, b) => a.record.start - b.record.start || String(a.key).localeCompare(b.key))
}

export function memberYear(leaves, year, now = new Date()) {
  const today = startOfDay(now)
  const list = valid(leaves)
  const { byType } = leaveReport(list, year)
  const absenceDays = list
    .filter((r) => r.start.getFullYear() === year && isAbsence(r))
    .reduce((n, r) => n + (r.days ?? 0), 0)
  const upcoming = list.filter((r) => r.start > today).sort((a, b) => a.start - b.start)
  return { byType, absenceDays, upcoming }
}

export const groupOf = (row, peers = true) =>
  isReport(row) || (isSelf(row) && !peers) ? "reports" : "teammates"

const RANK = { [RELATION.manager]: 0, [RELATION.self]: 1, [RELATION.peer]: 2, [RELATION.report]: 3 }
const byName = new Intl.Collator("tr", { sensitivity: "base" })
const nameOf = (row) => String(row.person?.name ?? row.person?.displayName ?? "")
const ranked = (a, b) => RANK[a.relation] - RANK[b.relation] || byName.compare(nameOf(a), nameOf(b))

export function teamOverview(people, leave, { now = new Date(), t, range = null } = {}) {
  const members = leave?.members ?? {}
  const rows = (people ?? []).map((person) => {
    const key = memberKey(person)
    const relation = relationOf(person)
    const m = members[key]
    const full = seesAll({ relation })
    const leaves = visibleLeaves({ relation }, m?.leaves).map((r) =>
      full && t ? { ...r, typeName: leaveTypeName(r.type, t) } : r,
    )
    return {
      key,
      person,
      relation,
      personnel: String(person.employeeId ?? "").trim() || m?.personnel || "",
      matched: Boolean(m?.personnel) || (isSelf({ relation }) && Boolean(m)),
      balance: full ? (m?.balance ?? null) : null,
      leaves,
      status: memberStatus(leaves, now),
    }
  })
  const input = rows.map((r) => ({ key: r.key, leaves: r.leaves }))
  const reports = rows.filter(isReport)
  const me = rows.filter(isSelf).length
  const remains = reports.map((r) => r.balance?.remain).filter((n) => n != null)
  const timeline = teamTimeline(input, now, {
    start: range?.first ?? "week",
    weeks: range?.weeks ?? 6,
  })
  const listed = [...rows].sort(ranked)
  const order = new Map(listed.map((r, i) => [r.key, i]))
  timeline.rows = [...timeline.rows].sort((a, b) => order.get(a.key) - order.get(b.key))
  const peers = rows.length - reports.length - me > 0
  for (const r of listed) r.group = groupOf(r, peers)
  const groups = ["teammates", "reports"]
    .map((id) => ({ id, rows: listed.filter((r) => r.group === id) }))
    .filter((g) => g.rows.length)
  return {
    rows: listed,
    groups,
    summary: {
      ...teamSummary(input, now),
      size: rows.length - me,
      reports: reports.length,
      teammates: rows.length - reports.length - me,
      avgRemain: remains.length ? remains.reduce((a, b) => a + b, 0) / remains.length : null,
    },
    timeline,
    upcoming: upcomingLeaves(input, now, range ? { from: range.from, to: range.to } : {}),
  }
}
