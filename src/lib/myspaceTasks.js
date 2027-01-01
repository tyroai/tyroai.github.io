import { useSyncExternalStore } from "react"
import { msalInstance } from "@/lib/msal"

const KEY = "tyro-myspace-tasks-v1"
const VERSION = 1
export const MAX_TASKS = 12
export const MAX_TITLE = 120

function ownerHash(identity) {
  let h = 5381
  const s = String(identity || "")
  for (let i = 0; i < s.length; i += 1) h = ((h << 5) + h + s.charCodeAt(i)) | 0
  return (h >>> 0).toString(36)
}

function currentOwner() {
  try {
    return ownerHash(msalInstance.getActiveAccount()?.username ?? "")
  } catch {
    return ownerHash("")
  }
}

function dayKey(d = new Date()) {
  const p = (n) => String(n).padStart(2, "0")
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

const EMPTY = Object.freeze([])
let snapshot = null
const listeners = new Set()

function read() {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return EMPTY
    const data = JSON.parse(raw)
    if (data?.v !== VERSION || data.owner !== currentOwner() || !Array.isArray(data.tasks)) {
      return EMPTY
    }
    const today = dayKey()
    return (
      data.tasks
        .filter((t) => t && typeof t.id === "string" && typeof t.title === "string")
        .filter((t) => !t.done || t.doneOn === today)
    )
  } catch {
    return EMPTY
  }
}

function write(tasks) {
  snapshot = tasks
  try {
    localStorage.setItem(KEY, JSON.stringify({ v: VERSION, owner: currentOwner(), tasks }))
  } catch {
  }
  for (const l of listeners) l()
}

function getSnapshot() {
  if (snapshot === null) snapshot = read()
  return snapshot
}

function subscribe(cb) {
  listeners.add(cb)
  const onStorage = (e) => {
    if (e.key === KEY) {
      snapshot = read()
      cb()
    }
  }
  window.addEventListener("storage", onStorage)
  return () => {
    listeners.delete(cb)
    window.removeEventListener("storage", onStorage)
  }
}

export function useMySpaceTasks() {
  return useSyncExternalStore(subscribe, getSnapshot, () => EMPTY)
}

export function addTask(title) {
  const clean = String(title ?? "")
    .trim()
    .slice(0, MAX_TITLE)
  const list = getSnapshot()
  if (!clean || list.length >= MAX_TASKS) return false
  const id = `t-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
  write([...list, { id, title: clean, done: false }])
  return true
}

export function toggleTask(id) {
  const today = dayKey()
  write(
    getSnapshot().map((t) =>
      t.id === id ? { ...t, done: !t.done, doneOn: !t.done ? today : undefined } : t,
    ),
  )
}

export function removeTask(id) {
  write(getSnapshot().filter((t) => t.id !== id))
}
