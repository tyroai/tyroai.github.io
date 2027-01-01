export interface DayEvent {
  owner?: unknown
  isAllDay?: boolean
  myResponse?: string | null
  start: Date
  end: Date
}

export function meetingsLeftToday<T extends DayEvent>(
  events: readonly T[] | null | undefined,
  now: number | Date,
): T[] {
  const at = typeof now === "number" ? now : now.getTime()
  const end = new Date(at)
  end.setHours(23, 59, 59, 999)
  return (events ?? [])
    .filter(
      (e) =>
        !e.owner &&
        !e.isAllDay &&
        e.myResponse !== "declined" &&
        e.end.getTime() > at &&
        e.start.getTime() <= end.getTime(),
    )
    .sort((a, b) => a.start.getTime() - b.start.getTime())
}
