import { msalInstance } from "@/lib/msal"
import { fnv1a } from "@/lib/snapshot"

export interface SavedView {
  id: string
  name: string
  query: string
}

const KEY = "tyro-ticket-views-v1"
export const NAME_MAX = 40
const NONE: readonly SavedView[] = []

const listeners = new Set<() => void>()
const owner = () => fnv1a(msalInstance.getActiveAccount()?.homeAccountId ?? "")
let held: { who: string; list: readonly SavedView[] } | null = null

function readAll(): Record<string, SavedView[]> {
  try {
    const all = JSON.parse(window.localStorage.getItem(KEY) ?? "{}")
    return all && typeof all === "object" && !Array.isArray(all) ? all : {}
  } catch {
    return {}
  }
}

const valid = (v: SavedView) =>
  typeof v?.id === "string" && typeof v.name === "string" && typeof v.query === "string"

export function savedViews(): readonly SavedView[] {
  const who = owner()
  if (held?.who !== who) {
    const list = readAll()[who]
    held = { who, list: Array.isArray(list) ? list.filter(valid) : NONE }
  }
  return held.list
}

function write(list: readonly SavedView[]) {
  const who = owner()
  held = { who, list }
  try {
    window.localStorage.setItem(KEY, JSON.stringify({ ...readAll(), [who]: list }))
  } catch {
  }
  listeners.forEach((fn) => fn())
}

const clean = (name: string) => name.trim().replace(/\s+/g, " ").slice(0, NAME_MAX)

export function saveView(name: string, query: string): void {
  const called = clean(name)
  if (!called) return
  const list = savedViews()
  const same = list.find((v) => v.name.toLocaleLowerCase() === called.toLocaleLowerCase())
  if (same) write(list.map((v) => (v === same ? { ...v, name: called, query } : v)))
  else write([...list, { id: `${Date.now().toString(36)}${list.length}`, name: called, query }])
}

export function renameView(id: string, name: string): void {
  const called = clean(name)
  if (called) write(savedViews().map((v) => (v.id === id ? { ...v, name: called } : v)))
}

export function removeView(id: string): () => void {
  const list = savedViews()
  const at = list.findIndex((v) => v.id === id)
  if (at < 0) return () => {}
  const gone = list[at]
  write(list.filter((v) => v.id !== id))
  return () => {
    const now = savedViews()
    if (!now.some((v) => v.id === id)) write([...now.slice(0, at), gone, ...now.slice(at)])
  }
}

interface Reader {
  query: string | null
  open: (query: string) => void
}
let reader: Reader | null = null

export function attachReader(next: Reader): () => void {
  reader = next
  listeners.forEach((fn) => fn())
  return () => {
    if (reader !== next) return
    reader = null
    listeners.forEach((fn) => fn())
  }
}

export const currentQuery = () => reader?.query ?? null

export function openView(query: string): boolean {
  if (!reader) return false
  reader.open(query)
  return true
}

export function subscribeViews(fn: () => void): () => void {
  const onStorage = (e: StorageEvent) => {
    if (e.key !== KEY) return
    held = null
    fn()
  }
  listeners.add(fn)
  window.addEventListener("storage", onStorage)
  return () => {
    listeners.delete(fn)
    window.removeEventListener("storage", onStorage)
  }
}
