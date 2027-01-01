import { useEffect, useState, useSyncExternalStore } from "react"
import { useMsal } from "@azure/msal-react"
import {
  cachedErpTeam,
  erpTeamVersion,
  loadErpTeam,
  subscribeErpTeam,
  type ErpTeam,
} from "@/lib/erpTeam"
import { isMsalConfigured } from "@/lib/msal"

/**
 * ERP'deki ekip (`lib/erpTeam`) ya da null (bekleniyor). `attempt` değişince okunamamış ekip
 * yeniden sorulur; cevaba dek yine "bekleniyor".
 */
export function useErpTeam(enabled = true, attempt = 0): ErpTeam | null {
  const { instance, accounts } = useMsal()
  const account = accounts[0] ?? null
  const key = account?.homeAccountId ?? null
  const [loaded, setLoaded] = useState<{ key: string; attempt: number; value: ErpTeam } | null>(
    null,
  )
  useSyncExternalStore(subscribeErpTeam, erpTeamVersion)

  useEffect(() => {
    if (!enabled || !account || !key || !isMsalConfigured || cachedErpTeam(key)) return undefined
    let live = true
    loadErpTeam(instance, account).then((value) => live && setLoaded({ key, attempt, value }))
    return () => {
      live = false
    }
  }, [enabled, key, instance, account, attempt])

  // Oturum yoksa ERP sorulmaz; `useMyTeam` Entra yolunun "oturum yok" cevabını verir.
  if (!key || !isMsalConfigured) return { source: "none" }
  const current = loaded?.key === key && loaded.attempt === attempt
  return cachedErpTeam(key) ?? (current ? loaded.value : null)
}
