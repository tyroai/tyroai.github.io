import {
  at,
  awayOn,
  baselineOf,
  dayLoad,
  freeWindows,
  longest,
  longestStreak,
  meetingsOn,
  PIECE_MIN,
  weekLoad,
  type Baseline,
  type CalEvent,
  type FocusTask,
  type Span,
  type WeekLoad,
  type Window,
} from "./shape"

export interface InsightFacts {
  meetings: number
  minutes: number
  first: Date | null
  last: Date | null
  blocks: Span[]
  windows: Window[]
  free: number
  pieces: number
  window: Window | null
  from: Date | null
  upcoming: number
  firstUpcoming: Date | null
  morning: number
  afternoon: number
  streak: ReturnType<typeof longestStreak>
  baseline: Baseline | null
  week: WeekLoad
  tasks: { open: number; overdue: number } | null
  away: boolean
}

export function factsOf(
  events: CalEvent[],
  day: Date,
  from: Date | null,
  { tasks, range }: { tasks: FocusTask[] | null; range: { start: Date | null; end: Date | null } },
): InsightFacts {
  const all = meetingsOn(events, day)
  const ahead = from ? meetingsOn(events, day, from) : all
  const load = dayLoad(events, day)
  const windows = freeWindows(events, day, from ? from.getTime() : null, { min: PIECE_MIN })
  const big = longest(windows.filter((w) => w.minutes >= 60))
  const noon = at(day, 12)
  const open = tasks?.filter((x) => !x.done) ?? null
  return {
    meetings: all.length,
    minutes: load.minutes,
    first: all[0]?.start ?? null,
    last: all.length ? all[all.length - 1].end : null,
    blocks: load.blocks,
    windows,
    free: windows.reduce((s, w) => s + w.minutes, 0),
    pieces: windows.length,
    window: big,
    from,
    upcoming: ahead.length,
    firstUpcoming: ahead[0]?.start ?? null,
    morning: ahead.filter((m) => m.start < noon).length,
    afternoon: ahead.filter((m) => m.start >= noon).length,
    streak: longestStreak(ahead),
    baseline: baselineOf(events, day, load.minutes, range),
    week: weekLoad(events, day, range),
    tasks: open ? { open: open.length, overdue: open.filter((x) => x.overdue).length } : null,
    away: awayOn(events, day),
  }
}
