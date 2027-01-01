import type { HistoryEntry } from "./types"

/** Görevi kapatan işlemler (ERP `WorkflowTrackingType`). */
const DECISIONS = new Set([
  "Approval",
  "Rejection",
  "RequestChange",
  "Delegation",
  "Recalled",
  "Cancellation",
])

/** Kapanan görevde son kararı veren satır (geçmiş yeniden eskiye); bilinmiyorsa null. */
export function decisionOf(rows: readonly HistoryEntry[]): HistoryEntry | null {
  return rows.find((r) => DECISIONS.has(r.type) && r.user) ?? null
}

/** İşlem "iş artık sende açık değil" diye mi reddedildi (görevlinin 403 · owner cevabı). */
export function isGone(err: unknown): boolean {
  const code = (err as { code?: unknown } | null)?.code
  return /\bowner$/.test(String(code ?? ""))
}
