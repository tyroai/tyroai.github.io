
export const ALERT_LEAD_MS = 15 * 60 * 1000
export const FINAL_MS = 60 * 1000
export const STARTED_GRACE_MS = 5 * 60 * 1000

const DISMISS_KEY = "tyro-meeting-alert-dismissed"

export const alertKey = (e) => `${e.id}@${+e.start}`

export const isAlertable = (e) =>
  Boolean(e?.start) && !e.owner && !e.isAllDay && !e.isCancelled && e.myResponse !== "declined"

export function nextAlert(events, now, dismissed = new Set()) {
  return (
    (events ?? [])
      .filter(isAlertable)
      .filter((e) => !dismissed.has(alertKey(e)))
      .filter((e) => now >= +e.start - ALERT_LEAD_MS && now < +e.start + STARTED_GRACE_MS)
      .sort((a, b) => a.start - b.start)[0] ?? null
  )
}

export const hasNearAlert = (events, now) =>
  (events ?? []).some(
    (e) =>
      isAlertable(e) &&
      +e.start - now < ALERT_LEAD_MS + 60 * 1000 &&
      +e.start + STARTED_GRACE_MS > now,
  )

export const alertPhase = (msLeft) =>
  msLeft <= 0 ? "started" : msLeft <= FINAL_MS ? "final" : "calm"

export function formatCountdown(msLeft) {
  const total = Math.max(0, Math.ceil(msLeft / 1000))
  const m = Math.floor(total / 60)
  const s = total % 60
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`
}

export function readDismissed(now = Date.now()) {
  try {
    const map = JSON.parse(localStorage.getItem(DISMISS_KEY) || "{}")
    return new Set(Object.keys(map).filter((k) => map[k] > now))
  } catch {
    return new Set()
  }
}

export function writeDismissed(key, until) {
  try {
    const now = Date.now()
    const map = JSON.parse(localStorage.getItem(DISMISS_KEY) || "{}")
    for (const k of Object.keys(map)) if (map[k] <= now) delete map[k]
    map[key] = until
    localStorage.setItem(DISMISS_KEY, JSON.stringify(map))
  } catch {
  }
}

export function previewEvent(startAt, events = [], now = startAt) {
  const upcoming = (events ?? [])
    .filter((e) => isAlertable(e) && +e.start > now)
    .sort((a, b) => a.start - b.start)
  const base = upcoming.find((e) => e.joinUrl) ?? upcoming[0]
  if (base) {
    const length = +base.end - +base.start
    return { ...base, start: new Date(startAt), end: new Date(startAt + length), preview: true }
  }
  const start = new Date(startAt)
  return {
    id: "preview",
    subject: "Weekly AI Meeting",
    start,
    end: new Date(startAt + 45 * 60 * 1000),
    isOnlineMeeting: true,
    joinUrl: "https://teams.microsoft.com/",
    location: "",
    organizer: "Mehmet Temiz",
    organizerAddress: "",
    myResponse: "accepted",
    attendees: [
      { name: "Mehmet Temiz", address: "", response: "accepted" },
      { name: "Emre Şahin", address: "", response: "accepted" },
      { name: "Kerime İkizler", address: "", response: "accepted" },
      { name: "Nevzat Çakmak", address: "", response: "none" },
      { name: "Ayşe Demir", address: "", response: "tentativelyAccepted" },
      { name: "Arzu Miray Çelen", address: "", response: "accepted" },
      { name: "Burak Tan", address: "", response: "none" },
      { name: "Selin Kaya", address: "", response: "declined" },
    ],
    preview: true,
  }
}
