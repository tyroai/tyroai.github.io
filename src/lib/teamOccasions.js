import { pickCompany, toCompany } from "@/lib/hrCompany"
import { parseIsoDate } from "@/lib/isoDate"
import { hireDayOf } from "@/lib/selfServiceProfile"


const DAY = 86400000

const lower = (s) =>
  String(s ?? "")
    .trim()
    .toLowerCase()

const real = (p) => (p && p.y > 1900 && p.m >= 1 && p.m <= 12 && p.d >= 1 ? p : null)

export function teamDatesFrom(rows) {
  const out = {}
  for (const row of rows ?? []) {
    const mail = lower(row?.mail)
    if (!mail) continue
    const birth = real(parseIsoDate(row.birth))
    const since = real(parseIsoDate(row.since))
    const prev = out[mail]
    out[mail] = {
      birth: prev?.birth ?? (birth ? { m: birth.m, d: birth.d } : null),
      since: prev?.since ?? since,
      companies: [...(prev?.companies ?? []), toCompany(row)].filter(Boolean),
    }
  }
  return out
}

const isLeap = (y) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0

export function nextDayMonth({ m, d }, today) {
  for (const y of [today.getFullYear(), today.getFullYear() + 1]) {
    const day = m === 2 && d === 29 && !isLeap(y) ? 28 : d
    const when = new Date(y, m - 1, day)
    if (when >= today) return when
  }
  return null
}

export const daysUntil = (today, date) => Math.round((date - today) / DAY)

export function nextBirthday(birth, today) {
  if (!birth?.m || !birth?.d) return null
  const date = nextDayMonth(birth, today)
  return date ? { kind: "birthday", date, inDays: daysUntil(today, date) } : null
}

export function nextAnniversary(since, today) {
  if (!since?.y || !since?.m || !since?.d) return null
  const date = nextDayMonth(since, today)
  if (!date) return null
  const years = date.getFullYear() - since.y
  return years >= 1 ? { kind: "anniversary", date, inDays: daysUntil(today, date), years } : null
}

const partOf = (date) =>
  date ? { y: date.getFullYear(), m: date.getMonth() + 1, d: date.getDate() } : null

export function memberOccasions(person, dates, today) {
  const hr = dates?.[lower(person?.address)] ?? dates?.[lower(person?.upn)] ?? null
  const since = partOf(hireDayOf(person?.employeeHireDate)) ?? hr?.since ?? null
  return [nextBirthday(hr?.birth, today), nextAnniversary(since, today)]
    .filter(Boolean)
    .sort((a, b) => a.inDays - b.inDays)
}

export function windowOccasions(rows, dates, first, last, today) {
  const out = new Map()
  for (const r of rows ?? []) {
    const list = memberOccasions(r.person, dates, first)
      .filter((o) => o.date <= last)
      .map((o) => ({ ...o, inDays: daysUntil(today, o.date) }))
    if (list.length) out.set(r.key, list)
  }
  return out
}

export function memberSince(person, dates) {
  const graph = hireDayOf(person?.employeeHireDate)
  if (graph) return graph
  const hr = dates?.[lower(person?.address)] ?? dates?.[lower(person?.upn)] ?? null
  return hr?.since ? new Date(hr.since.y, hr.since.m - 1, hr.since.d) : null
}

export function memberCompany(row, dates) {
  const addresses = [row?.person?.address, row?.person?.upn]
  const list = addresses.flatMap((a) => dates?.[lower(a)]?.companies ?? [])
  return pickCompany(list, { personnel: row?.personnel, addresses })
}

export const withOccasions = (rows, dates, today) =>
  rows.map((r) => ({
    ...r,
    occasions: memberOccasions(r.person, dates, today),
    since: memberSince(r.person, dates),
    company: memberCompany(r, dates),
  }))

export function soonList(upcoming, rows, { days = 42 } = {}) {
  const rank = { birthday: 1, anniversary: 2 }
  const items = [
    ...(upcoming ?? []).map((it) => ({ ...it, at: it.record.start, rank: 0 })),
    ...(rows ?? []).flatMap((r) =>
      (r.occasions ?? [])
        .filter((o) => o.inDays < days)
        .map((o) => ({ key: r.key, occasion: o, at: o.date, rank: rank[o.kind] })),
    ),
  ]
  return items.sort((a, b) => a.at - b.at || a.rank - b.rank || String(a.key).localeCompare(b.key))
}
