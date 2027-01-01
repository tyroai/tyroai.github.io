import { upcomingTrips } from "@/lib/travel"

const minutes = (d) => d.getHours() * 60 + d.getMinutes()

export function sceneSignals(events, now) {
  const today = new Date(now)
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate())
  const end = new Date(start.getTime() + 86_400_000)
  const meetings = (events ?? []).filter(
    (e) =>
      e?.start &&
      e?.end &&
      !e.owner &&
      !e.isAllDay &&
      e.myResponse !== "declined" &&
      new Date(e.start) >= start &&
      new Date(e.start) < end,
  )
  const first = meetings.reduce((a, e) => Math.min(a, minutes(new Date(e.start))), Infinity)
  const last = meetings.reduce((a, e) => {
    const done = new Date(e.end)
    return Math.max(a, done >= end ? 24 * 60 : minutes(done))
  }, -Infinity)
  return {
    firstMeeting: Number.isFinite(first) ? first : null,
    lastMeetingEnd: Number.isFinite(last) ? last : null,
    trip: upcomingTrips(events, start, 1).some((e) => new Date(e.end) > start),
  }
}
