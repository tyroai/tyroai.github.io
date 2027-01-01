import { useSyncExternalStore } from "react"

const KEY = "tyro-focus-timer-v1"
export const PRESETS = [15, 25, 50]
const IDLE = { minutes: 25, endsAt: null, left: null, doneAt: null }

export function sanitizeTimer(raw) {
  if (!raw || typeof raw !== "object") return IDLE
  const minutes = PRESETS.includes(raw.minutes) ? raw.minutes : IDLE.minutes
  const num = (v) => (Number.isFinite(v) && v > 0 ? v : null)
  const endsAt = num(raw.endsAt)
  const left = endsAt ? null : num(raw.left)
  return { minutes, endsAt, left, doneAt: endsAt || left ? null : num(raw.doneAt) }
}

export function remainingMs(state, now) {
  if (state.endsAt) return Math.min(state.minutes * 60000, Math.max(0, state.endsAt - now))
  if (state.left != null) return state.left
  return state.minutes * 60000
}

export function formatClock(ms) {
  const total = Math.ceil(ms / 1000)
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  const pad = (n) => String(n).padStart(2, "0")
  return h ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`
}

function read() {
  try {
    return sanitizeTimer(JSON.parse(localStorage.getItem(KEY) ?? "null"))
  } catch {
    return IDLE
  }
}

let state = typeof window === "undefined" ? IDLE : read()
const subs = new Set()
let alarm = null

function schedule() {
  clearTimeout(alarm)
  if (state.endsAt) alarm = setTimeout(finish, Math.max(0, state.endsAt - Date.now()) + 50)
}

function set(next) {
  state = next
  try {
    localStorage.setItem(KEY, JSON.stringify(next))
  } catch {
  }
  schedule()
  for (const fn of subs) fn()
}

function finish() {
  if (!state.endsAt) return
  if (Date.now() < state.endsAt) return schedule()
  set({ ...IDLE, minutes: state.minutes, doneAt: Date.now() })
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

function subscribe(fn) {
  subs.add(fn)
  return () => subs.delete(fn)
}

export const useFocusTimer = () =>
  useSyncExternalStore(
    subscribe,
    () => state,
    () => IDLE,
  )

export const startTimer = (minutes = state.minutes) =>
  set({ ...IDLE, minutes, endsAt: Date.now() + minutes * 60000 })

export function pauseTimer() {
  if (state.endsAt) set({ ...state, endsAt: null, left: Math.max(0, state.endsAt - Date.now()) })
}

export function resumeTimer() {
  if (state.left != null) set({ ...state, endsAt: Date.now() + state.left, left: null })
}

export const resetTimer = () => set({ ...IDLE, minutes: state.minutes })

export function setTimerMinutes(minutes) {
  if (!state.endsAt && PRESETS.includes(minutes)) set({ ...IDLE, minutes })
}
