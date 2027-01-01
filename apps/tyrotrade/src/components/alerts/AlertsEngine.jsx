import { useEffect } from "react"
import { useLocation } from "react-router-dom"
import { useMsal } from "@azure/msal-react"
import { useAccess } from "@/hooks/useAccess"
import { canOpenRoute } from "@/access"
import { isMsalConfigured } from "@/lib/msal"
import { isFixedCostsPath } from "@/lib/fixedCostsLink"
import { ALERTS, ruleEnabled } from "@/lib/alertsPolicy"
import {
  ownerHash,
  readAlertSnapshot,
  writeAlertSnapshot,
  snapshotIsStale,
  clearAlertsRanFlag,
  hasAlertsRunThisLoad,
  markAlertsRunThisLoad,
} from "@/lib/alertsStore"

const IDLE_DELAY_MS = 1500

export function AlertsEngine() {
  const access = useAccess()
  const { accounts } = useMsal()
  const identity = accounts?.[0]?.username ?? ""
  const onFixedCosts = isFixedCostsPath(useLocation().pathname)

  useEffect(() => {
    if (!ALERTS.enabled) return undefined
    if (!ruleEnabled("fixed-costs-overspend")) return undefined
    if (isMsalConfigured && !identity) return undefined
    if (!canOpenRoute(access, "fixed-costs")) return undefined
    if (onFixedCosts) return undefined

    const owner = ownerHash(identity)
    let cancelled = false
    let wrote = false

    const snap = readAlertSnapshot(owner)
    const nowMs = Date.now()

    if (hasAlertsRunThisLoad() && snap) return undefined

    if (snap && !snapshotIsStale(snap, ALERTS.rescanAfterMs, nowMs))
      return undefined

    markAlertsRunThisLoad()

    const run = async () => {
      try {
        const { evaluateOverspend } = await import("@/freight/lib/alerts/fixedCostsOverspend")
        const result = await evaluateOverspend(access, new Date())
        if (cancelled) return
        writeAlertSnapshot({
          owner,
          at: new Date().toISOString(),
          period: result.period,
          status: result.status,
          budgetMissing: result.budgetMissing ?? false,
          errorKind: result.errorKind,
          errorMessage: result.errorMessage,
          items: result.items,
        })
        wrote = true
        if (result.timings) console.info("[alerts] süreler:", result.timings)
      } catch (err) {
        console.debug("[alerts] değerlendirme düştü:", err)
      } finally {
        if (!wrote) clearAlertsRanFlag()
      }
    }

    const idle = window.requestIdleCallback
      ? window.requestIdleCallback(() => setTimeout(run, IDLE_DELAY_MS), { timeout: 8000 })
      : window.setTimeout(run, IDLE_DELAY_MS)

    return () => {
      cancelled = true
      if (!wrote) clearAlertsRanFlag()
      if (window.requestIdleCallback && window.cancelIdleCallback) window.cancelIdleCallback(idle)
      else window.clearTimeout(idle)
    }
  }, [access, identity, onFixedCosts])

  return null
}
