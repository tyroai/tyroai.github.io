import { addDays, parseYmd, startOfDay } from "@/lib/leaveDays"
import { leaveFrom, weekStart } from "@/lib/selfServiceTeam"


export const TIMELINE_RANGES = { weeks6: 6, months3: 13 }

export function timelineWindow(now = new Date(), { start = null, weeks = 6 } = {}) {
  const today = startOfDay(now)
  const floor = weekStart(parseYmd(leaveFrom(today)))
  const first = start ? weekStart(start < floor ? floor : start) : weekStart(today)
  const last = addDays(first, weeks * 7 - 1)
  const current = first <= today && today <= last
  const back = addDays(first, -weeks * 7)
  return {
    first,
    last,
    from: current ? today : first,
    to: current ? addDays(today, weeks * 7 - 1) : last,
    weeks,
    current,
    home: first.getTime() === weekStart(today).getTime(),
    prev: first > floor ? (back < floor ? floor : back) : null,
    next: addDays(first, weeks * 7),
  }
}
