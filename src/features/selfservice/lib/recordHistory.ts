import { fromWireHistory } from "@/lib/approvals/model"
import type { HistoryEntry, WireHistory } from "@/lib/approvals/types"
import { call } from "@/lib/leaveService"
import { recordKey } from "./recordKey"

export async function fetchRecordHistory(kind: string, id: string): Promise<HistoryEntry[]> {
  const key = recordKey(kind, id)
  if (!key) return []
  const { body } = await call(`record-history?${new URLSearchParams({ kind, key })}`)
  return ((body as { rows?: WireHistory[] }).rows ?? []).map(fromWireHistory)
}
