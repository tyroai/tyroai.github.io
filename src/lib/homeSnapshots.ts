import { readSnapshot, reviveDates, writeSnapshot } from "@/lib/snapshot"

type Obj = Record<string, unknown>
interface Keyed<T> {
  key: string
  state: T
}

function read<T>(
  name: string,
  account: string | null | undefined,
  key: string,
  revive?: (s: T) => T,
) {
  const snap = readSnapshot<Keyed<T>>(name, account)
  if (!snap || snap.value?.key !== key) return null
  return revive ? revive(snap.value.state) : snap.value.state
}


const CAL = "cal-board"
type CalState = {
  status: string
  events: Obj[]
  unreachable?: unknown[]
  range?: string | null
  stale?: boolean
}

export function calendarSnapshot(account: string | null | undefined, key: string): CalState | null {
  return read<CalState>(CAL, account, key, (s) => ({
    ...s,
    stale: true,
    events: (s.events ?? []).map((e) => reviveDates(e, ["start", "end"])),
  }))
}

export function saveCalendarSnapshot(
  account: string | null | undefined,
  key: string,
  state: CalState,
) {
  if (state.status !== "ready") return
  const events = state.events.map((e) => ({ ...e, bodyPreview: "" }))
  writeSnapshot(CAL, account, { key, state: { ...state, events } })
}


const MAIL = "mail-recent"
type MailState = { status: string; messages: Obj[]; unread: number; stale?: boolean }

export function mailSnapshot(account: string | null | undefined, key: string): MailState | null {
  return read<MailState>(MAIL, account, key, (s) => ({
    ...s,
    stale: true,
    messages: (s.messages ?? []).map((m) => reviveDates(m, ["received"])),
  }))
}

export function saveMailSnapshot(
  account: string | null | undefined,
  key: string,
  state: MailState,
) {
  if (state.status !== "ready") return
  const messages = state.messages.map((m) => ({ ...m, preview: "" }))
  writeSnapshot(MAIL, account, { key, state: { ...state, messages } })
}


const FOCUS = "focus-today"

export function focusSnapshot<T extends { day: string }>(
  account: string | null | undefined,
  day: string,
): T | null {
  return read<T>(FOCUS, account, day)
}

export function saveFocusSnapshot<T extends { day: string }>(
  account: string | null | undefined,
  value: T,
) {
  writeSnapshot(FOCUS, account, { key: value.day, state: value })
}

export function keepStale<S extends { status: string; stale?: boolean }>(
  prev: S,
  next: { status: string },
  hasData: (s: S) => boolean,
): S | { status: string } {
  if (next.status === "ready" || !prev.stale || prev.status !== "ready" || !hasData(prev))
    return next
  return { ...prev, refreshError: next }
}
