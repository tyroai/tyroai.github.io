import { useEffect, useState } from "react"
import { useMsal } from "@azure/msal-react"
import { isMsalConfigured } from "@/lib/msal"
import { ALERTS } from "@/lib/alertsPolicy"
import { ownerHash, readAlertSnapshot } from "@/lib/alertsStore"

export function useAlertCount() {
  const { accounts } = useMsal()
  const identity = accounts?.[0]?.username ?? ""
  const [count, setCount] = useState(0)

  useEffect(() => {
    if (!ALERTS.enabled) return undefined
    if (isMsalConfigured && !identity) return undefined
    const read = () => setCount(readAlertSnapshot(ownerHash(identity))?.items?.length ?? 0)
    read()
    window.addEventListener("tyrotrade:alerts", read)
    window.addEventListener("storage", read)
    return () => {
      window.removeEventListener("tyrotrade:alerts", read)
      window.removeEventListener("storage", read)
    }
  }, [identity])

  return count
}
