import { call } from "@/lib/leaveService"
import { recordKey } from "./recordKey"

export interface Approver {
  name: string
  email: string
  since: Date | null
}

type Wire = { name?: string; email?: string; since?: string | null }

const toDate = (v: unknown): Date | null => {
  const d = new Date(String(v ?? ""))
  return Number.isNaN(d.getTime()) || d.getFullYear() < 2000 ? null : d
}

export function toApprovers(rows: Wire[] | null | undefined): Approver[] {
  return (rows ?? [])
    .filter((r) => r?.name)
    .map((r) => ({ name: String(r.name), email: r.email ?? "", since: toDate(r.since) }))
}

export async function fetchWaitingOn(kind: string, id: string): Promise<Approver[]> {
  const key = recordKey(kind, id)
  if (!key) return []
  const { body } = await call(`waiting?${new URLSearchParams({ kind, key })}`)
  return toApprovers((body as { rows?: Wire[] }).rows)
}

export function daysWaiting(since: Date | null, now: Date = new Date()): number | null {
  if (!since) return null
  const day = (d: Date) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())
  return Math.max(0, Math.round((day(now) - day(since)) / 864e5))
}
