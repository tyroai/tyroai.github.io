import { STATUS } from "./graph"
import { parseIsoDate } from "./isoDate"
import { startOfDay } from "./leaveDays"


export const BIRTHDAY_DAYS = 14
export const ANNIVERSARY_DAYS = 14
export const WINDOW_SLACK_DAYS = 2

export function titleCaseName(raw) {
  return String(raw ?? "")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => {
      const lower = w.toLocaleLowerCase("tr")
      return lower.charAt(0).toLocaleUpperCase("tr") + lower.slice(1)
    })
    .join(" ")
}

function daysBetween(from, to) {
  return Math.round((to - from) / 86400000)
}

function nextAnniversary(today, part) {
  for (const year of [today.getFullYear(), today.getFullYear() + 1]) {
    const leap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0
    const feb29 = part.m === 2 && part.d === 29 && !leap
    const when = new Date(year, (feb29 ? 3 : part.m) - 1, feb29 ? 1 : part.d)
    if (when >= today) return when
  }
  return null
}

export function deriveCelebrations(rows, now = Date.now()) {
  const today = startOfDay(now)
  const birthdays = []
  const anniversaries = []
  const joiners = []
  for (const row of rows) {
    const name = titleCaseName(row.name)
    if (!name) continue
    const person = {
      key: String(row.mail || name).toLowerCase(),
      name,
      mail: row.mail || null,
      title: row.title || null,
    }
    const birth = parseIsoDate(row.birth)
    if (birth) {
      const when = nextAnniversary(today, birth)
      const inDays = when ? daysBetween(today, when) : null
      if (inDays !== null && inDays <= BIRTHDAY_DAYS + WINDOW_SLACK_DAYS) {
        birthdays.push({ ...person, inDays, month: birth.m, day: birth.d })
      }
    }
    const since = parseIsoDate(row.since)
    if (since) {
      const when = nextAnniversary(today, since)
      const inDays = when ? daysBetween(today, when) : null
      const years = when ? when.getFullYear() - since.y : 0
      const entry = { ...person, inDays, years, startYear: since.y, month: since.m, day: since.d }
      if (inDays !== null && inDays <= ANNIVERSARY_DAYS + WINDOW_SLACK_DAYS) {
        if (years >= 1) anniversaries.push(entry)
        else if (years === 0) joiners.push(entry)
      }
    }
  }
  birthdays.sort((a, b) => a.inDays - b.inDays || a.name.localeCompare(b.name, "tr"))
  anniversaries.sort(
    (a, b) => a.inDays - b.inDays || b.years - a.years || a.name.localeCompare(b.name, "tr"),
  )
  joiners.sort((a, b) => a.inDays - b.inDays || a.name.localeCompare(b.name, "tr"))
  return { birthdays, anniversaries, joiners }
}

export function narrowToToday(data, now = Date.now()) {
  const today = startOfDay(now)
  const fix = (list, days) =>
    (list ?? [])
      .map((p) => {
        const when = nextAnniversary(today, { m: p.month, d: p.day })
        const inDays = when ? daysBetween(today, when) : null
        const years = p.startYear && when ? when.getFullYear() - p.startYear : p.years
        return { ...p, inDays, years }
      })
      .filter((p) => p.inDays !== null && p.inDays <= days)
      .sort(
        (a, b) =>
          a.inDays - b.inDays ||
          (b.years ?? 0) - (a.years ?? 0) ||
          a.name.localeCompare(b.name, "tr"),
      )
  return {
    ...data,
    birthdays: fix(data.birthdays, BIRTHDAY_DAYS),
    anniversaries: fix(data.anniversaries, ANNIVERSARY_DAYS),
    joiners: fix(data.joiners, ANNIVERSARY_DAYS),
  }
}

export async function fetchCelebrations(now = Date.now()) {
  try {
    const { readCelebrationsService } = await import("@/lib/hrService")
    const rows = await readCelebrationsService()
    if (!rows) return { status: STATUS.error }
    const merged = new Map()
    for (const row of rows) {
      const mail = String(row.mail ?? "").toLowerCase()
      if (!mail.endsWith("@tyrotech.example")) continue
      merged.set(mail, { ...(merged.get(mail) ?? {}), ...row })
    }
    return { status: STATUS.ready, ...deriveCelebrations([...merged.values()], now) }
  } catch (err) {
    return { status: err?.kind === "denied" ? STATUS.denied : STATUS.error }
  }
}
