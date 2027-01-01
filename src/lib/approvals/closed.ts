import type { HistoryEntry } from "./types"

const DECISIONS = new Set([
  "Approval",
  "Rejection",
  "RequestChange",
  "Delegation",
  "Recalled",
  "Cancellation",
])

export function decisionOf(rows: readonly HistoryEntry[]): HistoryEntry | null {
  return rows.find((r) => DECISIONS.has(r.type) && r.user) ?? null
}

export function isGone(err: unknown): boolean {
  const code = (err as { code?: unknown } | null)?.code
  return /\bowner$/.test(String(code ?? ""))
}
