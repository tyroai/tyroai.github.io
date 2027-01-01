export interface NotchIndicator {
  text?: string
  count?: number
  dot?: boolean
  sr: string
  alert?: boolean
}

export const IND_MAX_CHARS = 7

export function tempText(temp: unknown): string | null {
  if (typeof temp !== "number" || !Number.isFinite(temp)) return null
  const n = Math.round(temp)
  return `${n === 0 ? 0 : n}°`
}

export function fitText(text: string | null | undefined): string | null {
  if (!text) return null
  return [...text].length <= IND_MAX_CHARS ? text : null
}

interface FocusTask {
  done?: boolean
  overdue?: boolean
}

export function focusTally(tasks: readonly FocusTask[] | null | undefined) {
  if (!tasks?.length) return null
  const done = tasks.filter((x) => x.done).length
  const late = tasks.filter((x) => !x.done && x.overdue).length
  return { done, total: tasks.length, late }
}

interface CalEvent {
  start: Date
  owner?: unknown
  isAllDay?: boolean
  myResponse?: string
}

export function nextSoonMeeting<E extends CalEvent>(
  events: readonly E[] | null | undefined,
  now: number,
  withinMs: number,
): E | null {
  let best: E | null = null
  for (const e of events ?? []) {
    if (e.owner || e.isAllDay || e.myResponse === "declined") continue
    const at = e.start.getTime()
    if (at <= now || at - now >= withinMs) continue
    if (!best || at < best.start.getTime()) best = e
  }
  return best
}

const REQUEST_LISTS = ["leaves", "expenses", "advances"] as const

export function pendingRequestCount(
  data: Partial<Record<(typeof REQUEST_LISTS)[number], { statusKind?: string }[] | null>> | null,
): number | null {
  if (!data) return null
  let n = 0
  for (const list of REQUEST_LISTS)
    for (const r of data[list] ?? []) if (r.statusKind === "pending") n += 1
  return n
}
