import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react"
import { actOn } from "@/lib/approvals/api"
import { isGone } from "@/lib/approvals/closed"
import {
  dropApprovals,
  getApprovalsSnap,
  loadApprovals,
  subscribeApprovals,
} from "@/lib/approvals/store"
import type { Approval, ApprovalAction } from "@/lib/approvals/types"

/** İşlenen satır önce solar, sonra boyu kapanır; liste ardından düşürür. */
export const LEAVE_MS = 320

export type ActOptions = { comment?: string; target?: string }
export type ActResult = {
  done: Approval[]
  failed: { item: Approval; message: string; gone: boolean }[]
}

type Status = "loading" | "ready" | "error"

const messageOf = (e: unknown) => (e instanceof Error ? e.message : String(e ?? ""))
const NONE: readonly Approval[] = []

/**
 * Onaylarım: liste, yenileme ve işlem. Liste ortak depodan (`lib/approvals/store`): son okunan
 * hemen görünür, bayatsa arkada yenilenir; Yenile belleği atlar. İşlem görev görev sırayla gider
 * (ERP her birini kişinin kullanıcısıyla işler; paralel istek ERP'yi yorar). Başarılı görev
 * satırdan solarak düşer (rozet, çan ve Kadran da düşürür); başarısız olan yerinde kalır.
 */
export function useApprovals() {
  const snap = useSyncExternalStore(subscribeApprovals, getApprovalsSnap, getApprovalsSnap)
  const [working, setWorking] = useState<ReadonlySet<string>>(new Set())
  const [leaving, setLeaving] = useState<ReadonlySet<string>>(new Set())
  const alive = useRef(true)

  useEffect(() => {
    alive.current = true
    void loadApprovals()
    return () => {
      alive.current = false
    }
  }, [])

  const refresh = useCallback(() => loadApprovals({ force: true }), [])
  const status: Status = snap.items ? "ready" : snap.failed && !snap.loading ? "error" : "loading"
  const items = snap.items ?? NONE
  const at = snap.at || null
  const busy = snap.loading

  const mark = (setter: typeof setWorking, ids: string[], on: boolean) =>
    setter((prev) => {
      const next = new Set(prev)
      for (const id of ids) {
        if (on) next.add(id)
        else next.delete(id)
      }
      return next
    })

  const act = useCallback(
    async (
      targets: readonly Approval[],
      action: ApprovalAction,
      opts: ActOptions = {},
    ): Promise<ActResult> => {
      const result: ActResult = { done: [], failed: [] }
      mark(
        setWorking,
        targets.map((t) => t.id),
        true,
      )
      for (const item of targets) {
        try {
          await actOn({
            Action: action,
            WorkItemId: item.id,
            CorrelationId: item.correlationId,
            Comment: opts.comment?.trim() ?? "",
            ...(action === "Delegate" ? { TargetEmail: opts.target ?? "" } : {}),
          })
          result.done.push(item)
        } catch (e) {
          result.failed.push({ item, message: messageOf(e), gone: isGone(e) })
        }
      }
      const doneIds = result.done.map((d) => d.id)
      // Başkasının işlediği görev listeden hemen düşer (liste eskiydi).
      dropApprovals(result.failed.filter((f) => f.gone).map((f) => f.item.id))
      // Sayfa kapandıysa işlenenler yine düşer: rozet, çan ve Kadran eski işi göstermesin.
      if (!alive.current) {
        dropApprovals(doneIds)
        return result
      }
      mark(
        setWorking,
        targets.map((t) => t.id),
        false,
      )
      mark(setLeaving, doneIds, true)
      setTimeout(() => {
        dropApprovals(doneIds)
        if (alive.current) mark(setLeaving, doneIds, false)
      }, LEAVE_MS)
      return result
    },
    [],
  )

  return { status, items, at, busy, refresh, act, working, leaving }
}
