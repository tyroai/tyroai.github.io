import { lazy, Suspense, useEffect, useMemo, useSyncExternalStore } from "react"
import { useFeedFresh } from "@/hooks/useFeedUnread"
import { usePageAccess } from "@/hooks/usePageAccess"
import { useApprovalsList } from "@/hooks/useApprovalsCount"
import { pendingFirst } from "@/lib/approvals/queue"
import { useFocusMode } from "@/lib/focusMode"
import {
  bellCounts,
  parseBellSeen,
  readBellNotice,
  readBellSeenRaw,
  specialKeysOf,
  subscribeBellSeen,
} from "@/lib/bellSeen"
import { useSpecialDaysData } from "../special-days/useSpecialDaysData"
import { BellButton } from "./BellButton"
import { useLeaveForms } from "@/hooks/useLeaveForms"
import { bellHandoff, bellReady, markBellIntent } from "./bellIntent"

const BellCenter = lazy(() => bellReady.then(() => import("./BellCenter")))
const none = () => null

function onFocus() {
  bellHandoff.focused = true
  markBellIntent()
}

function onBlur(e) {
  if (e.relatedTarget) bellHandoff.focused = false
}

function onClick() {
  bellHandoff.open = true
  markBellIntent()
}

export function BellPopover() {
  const quiet = useFocusMode().until != null
  const data = useSpecialDaysData()
  const feedOpen = usePageAccess().feed
  const feed = useFeedFresh()
  const raw = useSyncExternalStore(subscribeBellSeen, readBellSeenRaw, none)
  const notice = useSyncExternalStore(subscribeBellSeen, readBellNotice, none)
  const seen = useMemo(() => parseBellSeen(raw), [raw])
  const specialKeys = useMemo(() => specialKeysOf(data.soon, data.people), [data.soon, data.people])
  const form = useLeaveForms({ defer: true }).soon
  const approvalList = useApprovalsList()
  const approvals = useMemo(
    () => (approvalList.allowed ? pendingFirst(approvalList.items ?? [], new Date()) : []),
    [approvalList.allowed, approvalList.items],
  )
  const asks = useMemo(
    () => [notice, form && `lf:${form.id}`, ...approvals.map((a) => `ap:${a.id}`)].filter(Boolean),
    [notice, form, approvals],
  )
  const counts = bellCounts({ day: data.todayIso, specialKeys, notice: asks, feed }, seen)
  const badge = quiet ? 0 : counts.total

  useEffect(() => {
    const idle = window.requestIdleCallback
      ? window.requestIdleCallback(markBellIntent, { timeout: 5000 })
      : window.setTimeout(markBellIntent, 3000)
    return () => {
      if (window.cancelIdleCallback) window.cancelIdleCallback(idle)
      else window.clearTimeout(idle)
    }
  }, [])

  return (
    <Suspense
      fallback={
        <BellButton
          badge={badge}
          onPointerEnter={markBellIntent}
          onFocus={onFocus}
          onBlur={onBlur}
          onClick={onClick}
        />
      }
    >
      <BellCenter
        badge={badge}
        data={data}
        feed={feed}
        feedOpen={feedOpen}
        notice={notice}
        form={form}
        approvals={approvals}
        asks={asks}
        specialKeys={specialKeys}
      />
    </Suspense>
  )
}
