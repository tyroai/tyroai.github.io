import { useSyncExternalStore } from "react"

let editing = false
const subs = new Set()

export function setBoardEditing(next) {
  const value = typeof next === "function" ? next(editing) : Boolean(next)
  if (value === editing) return
  editing = value
  for (const fn of subs) fn()
}

function subscribe(fn) {
  subs.add(fn)
  return () => subs.delete(fn)
}

export const useBoardEditing = () =>
  useSyncExternalStore(
    subscribe,
    () => editing,
    () => false,
  )

export const focusBoardEditEntry = () => document.querySelector("[data-board-edit-toggle]")?.focus()

let toHeader = null
export function onToHeader(fn) {
  toHeader = fn
  return () => {
    if (toHeader === fn) toHeader = null
  }
}
export const requestToHeader = (slotId) => Boolean(toHeader?.(slotId))
export const WIDGET_DRAG_TYPE = "application/x-tyro-widget"
