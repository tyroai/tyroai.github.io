import { useSyncExternalStore } from "react"

let visible = false
let timer = null
const listeners = new Set()

function set(next) {
  if (visible === next) return
  visible = next
  for (const cb of listeners) cb()
}

export function showFirstReplyNotice({ duration = 6000 } = {}) {
  clearTimeout(timer)
  set(true)
  timer = setTimeout(() => set(false), duration)
}

export function hideFirstReplyNotice() {
  clearTimeout(timer)
  set(false)
}

function subscribe(cb) {
  listeners.add(cb)
  return () => listeners.delete(cb)
}

export const useFirstReplyNotice = () =>
  useSyncExternalStore(
    subscribe,
    () => visible,
    () => false,
  )
