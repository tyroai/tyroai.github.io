import { call } from "@/lib/leaveService"
import { recordKey } from "./recordKey"

/** Onayı beklenen kişi ve işin ona geldiği an. */
export interface Approver {
  name: string
  email: string
  since: Date | null
}

type Wire = { name?: string; email?: string; since?: string | null }

const toDate = (v: unknown): Date | null => {
  const d = new Date(String(v ?? ""))
  // ERP boş tarihi 1900 olarak verir.
  return Number.isNaN(d.getTime()) || d.getFullYear() < 2000 ? null : d
}

export function toApprovers(rows: Wire[] | null | undefined): Approver[] {
  return (rows ?? [])
    .filter((r) => r?.name)
    .map((r) => ({ name: String(r.name), email: r.email ?? "", since: toDate(r.since) }))
}

/** Kaydın onayı şu an kimde (görevlinin `waiting` ucu). Hata `LeaveServiceError`. */
export async function fetchWaitingOn(kind: string, id: string): Promise<Approver[]> {
  const key = recordKey(kind, id)
  if (!key) return []
  const { body } = await call(`waiting?${new URLSearchParams({ kind, key })}`)
  return toApprovers((body as { rows?: Wire[] }).rows)
}

/** İşin kişide durduğu takvim günü: 0 bugün geldi, 1 dün. */
export function daysWaiting(since: Date | null, now: Date = new Date()): number | null {
  if (!since) return null
  const day = (d: Date) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())
  return Math.max(0, Math.round((day(now) - day(since)) / 864e5))
}
