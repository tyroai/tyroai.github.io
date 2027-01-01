import { decodeForm } from "./requestDrafts"
import { onSessionClear } from "@/lib/sessionCache"

const sent = new Map()
let pending = null
const listeners = new Set()

export function stashSent(formId, receipts = []) {
  if (!formId) return
  sent.set(
    formId,
    receipts.map(({ file, rotate = 0 }) => ({ file, rotate })),
  )
  while (sent.size > 10) sent.delete(sent.keys().next().value)
}

export function requestEdit({ kind, form, formId, receipts = 0 }) {
  if (!form) return
  const files = sent.get(formId) ?? []
  pending = {
    kind,
    initial: { ...decodeForm(form), receipts: files },
    missing: Math.max(0, receipts - files.length),
  }
  listeners.forEach((fn) => fn())
}

export function requestFormEdit({ kind, initial, target }) {
  pending = { kind, initial, missing: 0, v2: true, target }
  listeners.forEach((fn) => fn())
}

export function takeEdit() {
  const out = pending
  pending = null
  return out
}

export function onEdit(fn) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

export function clearRequestEdits() {
  sent.clear()
  pending = null
}
onSessionClear(clearRequestEdits)
