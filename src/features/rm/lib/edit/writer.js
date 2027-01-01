import { createSnapshot, readPlan, RM_CONFLICT, writePlan } from "../docStore"
import { DOC_FORMAT } from "../importPlan"
import { getRmEntry, onRmClear, setRmEntry } from "@/lib/rm/rmCache"

const UNDO_MAX = 20
const SNAP_EVERY_MS = 30 * 60 * 1000

let stack = []
let lastSnap = 0
const listeners = new Set()

function emit() {
  for (const fn of listeners) fn(stack.length)
}

onRmClear(() => {
  stack = []
  lastSnap = 0
  emit()
})

export function subscribeUndo(fn) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

export function undoDepth() {
  return stack.length
}

function applyTo(doc, fn) {
  const next = structuredClone(doc)
  fn(next.format === DOC_FORMAT ? next.plan : next)
  return next
}

function push(item) {
  stack = [...stack.slice(-(UNDO_MAX - 1)), item]
  emit()
}

const isDev = (entry) => entry?.meta?.id === "dev"

let queue = Promise.resolve()

export function commitEdit(fn, label, note = label) {
  const run = queue.then(() => write(fn, label, note))
  queue = run.catch(() => {})
  return run
}

async function write(fn, label, note) {
  const cur = getRmEntry()
  if (!cur?.doc) throw new Error("rm: no plan")
  if (isDev(cur)) {
    const next = applyTo(cur.doc, fn)
    setRmEntry({ meta: { ...cur.meta, modifiedOn: new Date().toISOString() }, doc: next })
    push({ label, before: cur.doc, etag: null })
    return { merged: false }
  }
  if (Date.now() - lastSnap > SNAP_EVERY_MS) {
    try {
      await createSnapshot(cur.doc, note)
      lastSnap = Date.now()
    } catch {
    }
  }
  let base = cur
  let merged = false
  for (;;) {
    const next = applyTo(base.doc, fn)
    try {
      const meta = await writePlan(base.meta.id, base.meta.etag, next)
      setRmEntry({ meta, doc: next })
      push({ label, before: base.doc, etag: meta.etag })
      return { merged }
    } catch (err) {
      if (err.code !== RM_CONFLICT || merged) throw err
      merged = true
      const fresh = await readPlan()
      if (!fresh?.doc) throw err
      base = fresh
    }
  }
}

export async function undoLast() {
  const item = stack.at(-1)
  if (!item) return null
  const cur = getRmEntry()
  if (isDev(cur)) {
    setRmEntry({ meta: { ...cur.meta, modifiedOn: new Date().toISOString() }, doc: item.before })
  } else {
    if (cur?.meta?.etag !== item.etag) {
      const err = new Error("rm: plan changed since")
      err.code = RM_CONFLICT
      throw err
    }
    const meta = await writePlan(cur.meta.id, cur.meta.etag, item.before)
    setRmEntry({ meta, doc: item.before })
    const prev = stack.at(-2)
    if (prev) prev.etag = meta.etag
  }
  stack = stack.slice(0, -1)
  emit()
  return item.label
}
