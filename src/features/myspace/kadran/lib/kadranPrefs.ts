import { useSyncExternalStore } from "react"

const KEY = "tyro-kadran-v1"
const EVENT = "tyro:kadran-prefs"
const DIALS = ["saat", "dijital", "jarvis", "insan"] as const
export type DialPref = (typeof DIALS)[number]
export const DEFAULT_DIAL: DialPref = "insan"

function read(): DialPref {
  try {
    const v = JSON.parse(window.localStorage.getItem(KEY) ?? "{}")?.dial
    return (DIALS as readonly string[]).includes(v) ? (v as DialPref) : DEFAULT_DIAL
  } catch {
    return DEFAULT_DIAL
  }
}

export function setDialPref(dial: DialPref): void {
  try {
    if (dial === DEFAULT_DIAL) window.localStorage.removeItem(KEY)
    else window.localStorage.setItem(KEY, JSON.stringify({ dial }))
  } catch {
  }
  window.dispatchEvent(new Event(EVENT))
}

function subscribe(cb: () => void): () => void {
  window.addEventListener(EVENT, cb)
  window.addEventListener("storage", cb)
  return () => {
    window.removeEventListener(EVENT, cb)
    window.removeEventListener("storage", cb)
  }
}

export const useDialPref = (): DialPref => useSyncExternalStore(subscribe, read, () => DEFAULT_DIAL)
