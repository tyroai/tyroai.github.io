
export type Group = "now" | "work" | "day" | "ahead" | "time" | "calm"

export interface Signals {
  now: Date
  weekend: boolean
  meeting: { key: "now" | "imminent" | "soon" } | null
  day: boolean
  dayKey?: string | null
  left: number
  freeRange: string | null
  leave: { days: number } | null
  overdue: number
  invites: number
  importantMail: number
  tibotLate: number
  tomorrowFirst: Date | null
  offerKey: string | null
}

export interface Situation {
  id: string
  group: Group
  score: number
  covers?: Group[]
}

const MEET_ID = { now: "meetNow", imminent: "meetImminent", soon: "meetSoon" } as const
const LUNCH = [12 * 60, 13 * 60 + 30]
const EVENING = 18 * 60
const EARLY_START = 9 * 60 + 30

export function situations(s: Signals): Situation[] {
  const out: Situation[] = []
  const add = (id: string, group: Group, score: number, covers?: Group[]) =>
    out.push({ id, group, score, ...(covers ? { covers } : {}) })
  const mins = s.now.getHours() * 60 + s.now.getMinutes()
  const weekday = s.now.getDay()
  const workday = !s.weekend
  const evening = workday && mins >= EVENING

  if (s.meeting)
    add(MEET_ID[s.meeting.key], "now", { now: 95, imminent: 92, soon: 75 }[s.meeting.key])

  if (workday && s.overdue && s.leave && s.leave.days <= 5)
    add("overdueLeave", "ahead", 80, ["work"])
  if (s.overdue && s.freeRange && workday && !evening) add("overdueWindow", "work", 70)
  if (s.overdue && weekday === 5 && mins >= 14 * 60) add("overdueFriday", "work", 66, ["time"])
  if (workday && s.tibotLate) add("tibot", "work", 58)
  if (s.importantMail && workday) add(mins < 12 * 60 ? "mailMorning" : "mail", "work", 55)
  if (workday && s.overdue) add("overdue", "work", 50)
  if (s.invites && workday) add("invites", "work", 45)

  if (s.day) add("day", "day", 60)
  else if (s.left) add("left", "day", 40)

  if (s.leave) add("leave", "ahead", s.leave.days <= 3 ? 72 : 52)
  if (evening && s.tomorrowFirst && s.dayKey !== "nextEarly") {
    const first = s.tomorrowFirst.getHours() * 60 + s.tomorrowFirst.getMinutes()
    if (first <= EARLY_START) add("tomorrowEarly", "ahead", 66)
  }

  if (s.weekend) add("weekend", "time", 44)
  else if (evening) add("evening", "time", 36)
  else if (weekday === 5 && mins >= 14 * 60) add("friday", "time", 40)
  else if (weekday === 1 && mins < 12 * 60) add("monday", "time", 38)
  else if (mins >= LUNCH[0] && mins < LUNCH[1] && s.meeting?.key !== "now") add("lunch", "time", 34)

  add("calm", "calm", 10)
  return out
}

const OFFER_TOPIC: Record<string, string[]> = {
  mail: ["mail", "mailMorning"],
  invites: ["invites"],
  overdue: ["overdue"],
  rest: ["tomorrowEarly", "evening"],
  tomorrow: ["tomorrowEarly", "evening"],
  week: ["monday"],
}

export function pickSituations(all: Situation[], offerKey: string | null, max = 2): Situation[] {
  const hidden = new Set(offerKey ? (OFFER_TOPIC[offerKey] ?? []) : [])
  const taken = new Set<Group>()
  const picked: Situation[] = []
  for (const c of [...all].sort((a, b) => b.score - a.score)) {
    if (picked.length >= max) break
    if (hidden.has(c.id) || taken.has(c.group)) continue
    if (c.group === "calm" && (taken.has("work") || taken.has("day") || taken.has("now"))) continue
    picked.push(c)
    taken.add(c.group)
    for (const g of c.covers ?? []) taken.add(g)
  }
  return picked
}
