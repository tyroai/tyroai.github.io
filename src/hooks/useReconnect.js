import { useState } from "react"
import { useMsal } from "@azure/msal-react"
import { reconnectSession } from "@/lib/reconnect"

export function useReconnect() {
  const { instance } = useMsal()
  const [busy, setBusy] = useState(false)
  const reconnect = async () => {
    setBusy(true)
    await reconnectSession(instance)
  }
  return { reconnect, busy }
}
