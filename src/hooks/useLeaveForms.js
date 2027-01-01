import { useEffect, useMemo, useState, useSyncExternalStore } from "react"
import { useMsal } from "@azure/msal-react"
import { usePageAccess } from "@/hooks/usePageAccess"
import { useMinuteNow } from "@/hooks/useMinuteNow"
import {
  dueLeaveForms,
  markLeaveFormSent,
  parseSentForms,
  readSentFormsRaw,
  soonLeaveForm,
  subscribeSentForms,
} from "@/lib/leaveForms"

const none = () => ""

export function useLeaveForms({ defer = false } = {}) {
  const { accounts } = useMsal()
  const account = accounts[0]
  const { selfService } = usePageAccess()
  const [leaves, setLeaves] = useState(null)
  const raw = useSyncExternalStore(subscribeSentForms, readSentFormsRaw, none)
  const now = useMinuteNow()
  const [y, m, d] = [now.getFullYear(), now.getMonth(), now.getDate()]
  const today = useMemo(() => new Date(y, m, d), [y, m, d])

  useEffect(() => {
    if (!selfService || !account) return undefined
    let alive = true
    const run = () =>
      import("@/lib/leaveRecords")
        .then((m) => m.loadLeaveRecords(account))
        .then((l) => alive && setLeaves(l))
        .catch(() => {})
    if (!defer) {
      run()
      return () => {
        alive = false
      }
    }
    const idle = window.requestIdleCallback ?? ((fn) => window.setTimeout(fn, 2000))
    const cancel = window.cancelIdleCallback ?? window.clearTimeout
    const id = idle(run, { timeout: 8000 })
    return () => {
      alive = false
      cancel(id)
    }
  }, [selfService, account, defer])

  const due = useMemo(
    () => (selfService ? dueLeaveForms(leaves, parseSentForms(raw), today) : []),
    [selfService, leaves, raw, today],
  )
  const soon = useMemo(() => soonLeaveForm(due, today), [due, today])
  return { due, soon, leaves, markSent: markLeaveFormSent }
}
