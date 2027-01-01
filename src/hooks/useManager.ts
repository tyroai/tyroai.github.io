import { useEffect, useState } from "react"
import { useMsal } from "@azure/msal-react"
import { fetchMyManager } from "@/hooks/useMyManager"
import { resolveManager, type Manager } from "@/lib/erpManager"
import { STATUS, type MsalAccount, type MsalInstance } from "@/lib/graph"
import { createSessionCache } from "@/lib/sessionCache"

/**
 * Oturumdaki kişinin bağlı olduğu kişi, ERP'den (`lib/erpManager`). Ekranda
 * "bağlı olduğun kişi" yazan her yer bunu okur. Ekip de ERP'den
 * (`useMyTeam`, ADR 0018).
 */

export type ManagerState = { status: string; manager: Manager | null }

// homeAccountId → sonuç. Başkasının adı ve sicili: yalnız bellekte, çıkışta düşer.
const cache = createSessionCache({ name: "manager" })
const LOADING: ManagerState = { status: "loading", manager: null }
const SIGNED_OUT: ManagerState = { status: STATUS.unauthenticated, manager: null }

async function load(
  instance: MsalInstance,
  account: MsalAccount & { homeAccountId: string },
): Promise<ManagerState> {
  return cache.dedupe(account.homeAccountId, async (commit: (v: ManagerState) => boolean) => {
    let status: string = STATUS.ready
    const graph = fetchMyManager(instance, account).then(
      (res: { status: string; manager: Manager | null }) => {
        status = res.status
        return res.manager
      },
    )
    const manager = await resolveManager(instance, account, graph).catch(() => {
      status = STATUS.error
      return null
    })
    const value = { status: manager ? STATUS.ready : status, manager }
    // Sorulamadıysa tutulmaz: sonraki açılış yeniden sorar.
    if (value.status === STATUS.ready) commit(value)
    return value
  })
}

export function useManagerState(enabled = true): ManagerState {
  const { instance, accounts } = useMsal()
  const account = accounts[0] ?? null
  const key = account?.homeAccountId ?? null
  const [state, setState] = useState<{ key: string; value: ManagerState } | null>(null)

  useEffect(() => {
    if (!enabled || !account || !key || cache.has(key)) return undefined
    let alive = true
    load(instance, account).then((value) => alive && setState({ key, value }))
    return () => {
      alive = false
    }
  }, [enabled, instance, account, key])

  if (!key) return SIGNED_OUT
  return (
    (cache.get(key) as ManagerState | undefined) ?? (state?.key === key ? state.value : LOADING)
  )
}

export const useManager = (enabled = true): Manager | null => useManagerState(enabled).manager
