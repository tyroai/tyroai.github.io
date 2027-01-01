
export const PRESENCE_CHOICES = [
  "Available",
  "Busy",
  "DoNotDisturb",
  "BeRightBack",
  "Away",
] as const
export type PresenceChoice = (typeof PRESENCE_CHOICES)[number]

export type PresenceTone = "available" | "busy" | "dnd" | "away" | "offline"

export function presenceTone(availability: string | null | undefined): PresenceTone {
  switch (availability) {
    case "Available":
    case "AvailableIdle":
      return "available"
    case "Busy":
    case "BusyIdle":
      return "busy"
    case "DoNotDisturb":
      return "dnd"
    case "BeRightBack":
    case "Away":
      return "away"
    default:
      return "offline"
  }
}

const ACTIVITIES = new Set([
  "InAMeeting",
  "InACall",
  "InAConferenceCall",
  "Presenting",
  "Focusing",
  "OutOfOffice",
  "OffWork",
  "UrgentInterruptionsOnly",
])

export const presenceLabelKey = (
  availability: string | null | undefined,
  activity?: string | null,
): string => {
  if (activity && ACTIVITIES.has(activity)) return `control.presence.activity.${activity}`
  const a = availability ?? ""
  if ((PRESENCE_CHOICES as readonly string[]).includes(a)) return `control.presence.${a}`
  return `control.presence.tone.${presenceTone(a)}`
}

export type PresenceReason = "meeting" | "call" | "presenting" | "focusing" | "oof"
const REASONS: Record<string, PresenceReason> = {
  InAMeeting: "meeting",
  InACall: "call",
  InAConferenceCall: "call",
  Presenting: "presenting",
  Focusing: "focusing",
  OutOfOffice: "oof",
}
const BY_HAND = new Set(["Busy", "DoNotDisturb", "BeRightBack"])

export type PresenceSource =
  | { by: "focus"; until: number }
  | { by: "you"; until: number | null }
  | { by: "teams"; reason: PresenceReason | null }

export function presenceSource({
  availability,
  activity,
  mine,
  focus,
  now,
}: {
  availability: string | null | undefined
  activity: string | null | undefined
  mine: { choice: string; until: number } | null
  focus: { until: number } | null
  now: number
}): PresenceSource {
  if (focus && focus.until > now && availability === "DoNotDisturb")
    return { by: "focus", until: focus.until }
  if (mine && mine.until > now && availability === mine.choice)
    return { by: "you", until: mine.until }
  if (activity && activity === availability && BY_HAND.has(activity))
    return { by: "you", until: null }
  return { by: "teams", reason: (activity && REASONS[activity]) || null }
}

export const PRESENCE_DURATIONS = [60, "time", "day"] as const
export type PresenceDuration = (typeof PRESENCE_DURATIONS)[number]

const hhmm = (minutes: number): string =>
  `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`

export function defaultUntil(now: number): string {
  const d = new Date(now)
  const minute = d.getHours() * 60 + d.getMinutes()
  return hhmm((Math.ceil(minute / 30) * 30 + 30) % (24 * 60))
}

export function presenceMinutes(choice: PresenceDuration, now: number, until = ""): number {
  if (choice === 60) return 60
  const end = new Date(now)
  if (choice === "day") end.setHours(23, 59, 0, 0)
  else {
    const [h, m] = until.split(":").map(Number)
    if (!Number.isInteger(h) || !Number.isInteger(m) || h > 23 || m > 59) return 60
    end.setHours(h, m, 0, 0)
    if (end.getTime() <= now) end.setDate(end.getDate() + 1)
  }
  return Math.max(5, Math.round((end.getTime() - now) / 60_000))
}

export const isoMinutes = (minutes: number): string => `PT${Math.max(5, Math.round(minutes))}M`
