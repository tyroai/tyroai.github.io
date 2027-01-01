import { useEffect, useState } from "react"
import { readHistory } from "@/lib/approvals/api"
import type { HistoryEntry } from "@/lib/approvals/types"

export type HistoryState = {
  status: "loading" | "ready" | "error"
  rows: HistoryEntry[]
  /** İş artık kişide açık değil. */
  closed: boolean
}

const LOADING: HistoryState = { status: "loading", rows: [], closed: false }

/** Belgenin geçmişi: pencere açılınca bir kez okunur (`TRYAIWorkflowHistoryEntity`). */
export function useApprovalHistory(correlationId: string | undefined): HistoryState {
  const [state, setState] = useState<{ id: string; value: HistoryState } | null>(null)
  useEffect(() => {
    if (!correlationId) return undefined
    let alive = true
    const put = (value: HistoryState) => alive && setState({ id: correlationId, value })
    readHistory(correlationId).then(
      (h) => put({ status: "ready", ...h }),
      () => put({ status: "error", rows: [], closed: false }),
    )
    return () => {
      alive = false
    }
  }, [correlationId])
  return state && state.id === correlationId ? state.value : LOADING
}
