import { onSessionClear } from "@/lib/sessionCache"
import { readAssigned } from "./api"
import { awaitsMe } from "./model"
import type { Approval } from "./types"


export const LIST_TTL_MS = 15 * 60_000

export type ApprovalsSnap = {
  items: readonly Approval[] | null
  at: number
  loading: boolean
  failed: boolean
}

const EMPTY: ApprovalsSnap = Object.freeze({ items: null, at: 0, loading: false, failed: false })
let snap: ApprovalsSnap = EMPTY
let inflight: Promise<boolean> | null = null
let epoch = 0
const listeners = new Set<() => void>()

function put(next: Partial<ApprovalsSnap>): void {
  snap = { ...snap, ...next }
  for (const fn of listeners) fn()
}

export function getApprovalsSnap(): ApprovalsSnap {
  return snap
}

export function subscribeApprovals(fn: () => void): () => void {
  listeners.add(fn)
  return () => {
    listeners.delete(fn)
  }
}

export function pendingOf(s: ApprovalsSnap = snap): number {
  return s.items ? s.items.filter(awaitsMe).length : 0
}

export function isApprovalsFresh(now = Date.now()): boolean {
  return snap.items != null && snap.at > 0 && now - snap.at < LIST_TTL_MS
}

type LoadOptions = {
  force?: boolean
  read?: () => Promise<Approval[]>
  now?: number
}

export function loadApprovals({
  force = false,
  read = readAssigned,
  now = Date.now(),
}: LoadOptions = {}): Promise<boolean> {
  if (!force && isApprovalsFresh(now)) return Promise.resolve(true)
  if (inflight) return inflight
  const mine = epoch
  put({ loading: true })
  inflight = read()
    .then(
      (items) => {
        if (mine !== epoch) return false
        put({ items, at: now, loading: false, failed: false })
        return true
      },
      () => {
        if (mine !== epoch) return false
        put({ loading: false, failed: true })
        return false
      },
    )
    .finally(() => {
      if (mine === epoch) inflight = null
    })
  return inflight
}

export function dropApprovals(ids: readonly string[]): void {
  if (!snap.items || !ids.length) return
  const gone = new Set(ids)
  const items = snap.items.filter((i) => !gone.has(i.id))
  if (items.length !== snap.items.length) put({ items })
}

export function clearApprovals(): void {
  epoch += 1
  inflight = null
  snap = EMPTY
  for (const fn of listeners) fn()
}

onSessionClear(clearApprovals)
