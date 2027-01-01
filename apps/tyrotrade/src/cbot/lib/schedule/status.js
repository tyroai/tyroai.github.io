import { ET, addDays, zoneDay, zonedTime } from "./time"
import { RELEASE_TIME, STATIC_SOURCES, locate, sourceEvents } from "./rules"

export const SOURCE_IDS = ["wasde", "cropProgress", "calendar", "exportSales", "exportInspections", "cot"]

const HOUR = 3_600_000
export const SOON_MS = 24 * HOUR
const PIPELINE_DAYS = new Set([1, 2, 3, 4, 5])
const INGEST_SLACK_MS = 3 * HOUR
const ESTIMATE_GRACE_MS = 48 * HOUR

export const STATE_TONE = {
  ok: "ok",
  soon: "warn",
  pending: "warn",
  check: "warn",
  late: "error",
  someLate: "warn",
  static: "static",
  none: "none",
}

export function ingestDeadline(at, estimated = false) {
  const start = at.getTime() + 15 * 60_000
  const d = new Date(start)
  let run = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 23, 30)
  while (run < start || !PIPELINE_DAYS.has(new Date(run).getUTCDay())) run += 24 * HOUR
  return new Date(run + INGEST_SLACK_MS + (estimated ? ESTIMATE_GRACE_MS : 0))
}

function releaseOf(id, entry, current, now) {
  if (current && current.at <= now && (!entry.releasedAt || current.day === entry.releasedAt)) return current.at
  if (entry.releasedAt && /^\d{4}-\d{2}-\d{2}$/.test(entry.releasedAt)) {
    return zonedTime(entry.releasedAt, RELEASE_TIME[id] ?? "12:00", ET)
  }
  return null
}

export function sourceStatus(id, entry, now, schedule) {
  const row = { id, period: entry?.period ?? null, fetchedAt: entry?.fetchedAt ?? null, error: entry?.status === "error" }
  const done = (state, extra) => ({ ...row, state, tone: STATE_TONE[state], target: null, remainingMs: null, ...extra })
  if (!entry) return done("none")
  if (STATIC_SOURCES.has(id)) return done("static", { releasedAt: null, ageMs: null })

  const today = zoneDay(now, ET)
  const from = [addDays(today, -60), entry.period ? addDays(entry.period, -7) : null].filter(Boolean).sort()[0]
  const events = sourceEvents(id, { from, to: addDays(today, 200), schedule })
  const { last, next } = locate(events, now)
  const current = entry.period ? (events.find((e) => e.period === entry.period) ?? null) : null
  const releasedAt = releaseOf(id, entry, current, now)
  const behind = Boolean(last && entry.period && entry.period < last.period)

  let state
  if (behind) state = now >= ingestDeadline(last.at, last.estimated) ? "late" : row.error ? "check" : "pending"
  else if (row.error) state = "check"
  else if (next && next.at - now <= SOON_MS) state = "soon"
  else state = "ok"

  const target = behind ? last : next
  return {
    ...row,
    state,
    tone: STATE_TONE[state],
    releasedAt,
    ageMs: releasedAt ? now - releasedAt : null,
    target,
    behind,
    remainingMs: target ? target.at - now : null,
    offSeason: id === "cropProgress" && !behind && Boolean(next?.seasonStart),
  }
}

export function sourceRows(manifest, now) {
  return SOURCE_IDS.map((id) => sourceStatus(id, manifest?.sources?.[id] ?? null, now, manifest?.schedule))
}

export function buttonState(rows) {
  const live = rows.filter((r) => r.state !== "static" && r.state !== "none")
  if (!live.length) return "none"
  const late = live.filter((r) => r.state === "late").length
  if (!late) return "ok"
  return late === live.length ? "late" : "someLate"
}

export function splitDuration(ms) {
  const total = Math.round(Math.abs(ms) / 60_000)
  return { d: Math.floor(total / 1440), h: Math.floor((total % 1440) / 60), m: total % 60 }
}
