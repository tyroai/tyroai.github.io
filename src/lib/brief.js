import { addDays, isWeekend, startOfDay } from "@/lib/leaveDays"


export { isWeekend }

export function nextWorkday(date) {
  let d = addDays(startOfDay(date), 1)
  while (isWeekend(d)) d = addDays(d, 1)
  return d
}

export function dayPart(date) {
  const h = date.getHours()
  return h < 12 ? "morning" : h < 18 ? "afternoon" : "evening"
}

export function meetingsOn(events, day, from = null) {
  const start = startOfDay(day)
  const end = addDays(start, 1)
  return (events ?? [])
    .filter(
      (e) =>
        !e.owner &&
        !e.isAllDay &&
        e.myResponse !== "declined" &&
        e.start < end &&
        e.end > (from && from > start ? from : start),
    )
    .sort((a, b) => a.start - b.start)
}

export function briefItems({
  invites = 0,
  unread = 0,
  important = 0,
  overdue = 0,
  open = 0,
  feed = 0,
  tibot = 0,
  tibotLate = 0,
  tibotWaiting = 0,
}) {
  const items = []
  if (invites) items.push({ id: "invites", n: invites })
  if (unread) items.push({ id: "mail", n: unread, important })
  if (overdue) items.push({ id: "overdue", n: overdue })
  if (tibot) items.push({ id: "tibot", n: tibot, late: tibotLate })
  if (open) items.push({ id: "tasks", n: open })
  if (tibotWaiting) items.push({ id: "tibotWaiting", n: tibotWaiting })
  if (feed) items.push({ id: "feed", n: feed })
  return items
}

export function newSince(messages, since) {
  if (!since) return 0
  return (messages ?? []).filter((m) => m.received && m.received > since).length
}
