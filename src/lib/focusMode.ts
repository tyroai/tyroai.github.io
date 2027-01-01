import { useSyncExternalStore } from "react"
import { FOCUS_MODE_KEY } from "@/lib/quietMode"

const KEY = FOCUS_MODE_KEY

export type FocusChoice = 30 | 60 | 120 | "day"
export const FOCUS_CHOICES: FocusChoice[] = [30, 60, 120, "day"]
export const FOCUS_DEFAULT: FocusChoice = 60

export interface FocusState {
  until: number | null
  choice?: FocusChoice
}

const OFF: FocusState = { until: null }

export function focusUntil(choice: FocusChoice, now: number): number {
  if (choice === "day") {
    const end = new Date(now)
    end.setHours(23, 59, 59, 999)
    return end.getTime()
  }
  return now + choice * 60000
}

export function sanitizeFocus(raw: unknown, now: number): FocusState {
  const r = raw as { until?: unknown; choice?: unknown } | null
  const until = r?.until
  if (typeof until !== "number" || !Number.isFinite(until) || until <= now) return OFF
  const choice = FOCUS_CHOICES.find((c) => c === r?.choice)
  return choice ? { until, choice } : { until }
}

export const isFocusOn = (s: FocusState, now: number): boolean => s.until != null && s.until > now

export const focusLeftMin = (s: FocusState, now: number): number =>
  s.until == null ? 0 : Math.max(0, Math.ceil((s.until - now) / 60000))

function read(): FocusState {
  try {
    return sanitizeFocus(JSON.parse(localStorage.getItem(KEY) ?? "null"), Date.now())
  } catch {
    return OFF
  }
}

let state: FocusState = typeof window === "undefined" ? OFF : read()
const subs = new Set<() => void>()
let timer: ReturnType<typeof setTimeout> | undefined

function schedule() {
  clearTimeout(timer)
  if (state.until == null) return
  const wait = Math.min(state.until - Date.now(), 3600000)
  timer = setTimeout(
    () => {
      if (state.until != null && state.until <= Date.now()) set(OFF)
      else schedule()
    },
    Math.max(0, wait) + 50,
  )
}

function set(next: FocusState) {
  state = next
  try {
    if (next.until == null) localStorage.removeItem(KEY)
    else localStorage.setItem(KEY, JSON.stringify(next))
  } catch {
  }
  schedule()
  for (const fn of subs) fn()
}

if (typeof window !== "undefined") {
  schedule()
  window.addEventListener("storage", (e) => {
    if (e.key !== KEY) return
    state = read()
    schedule()
    for (const fn of subs) fn()
  })
}

function subscribe(fn: () => void) {
  subs.add(fn)
  return () => {
    subs.delete(fn)
  }
}

export function setFocusMode(choice: FocusChoice | null) {
  set(choice == null ? OFF : { until: focusUntil(choice, Date.now()), choice })
}

export const focusModeOn = (): boolean => isFocusOn(state, Date.now())

export const useFocusMode = (): FocusState =>
  useSyncExternalStore(
    subscribe,
    () => state,
    () => OFF,
  )
