import { useEffect, useState } from "react"
import { useMsal } from "@azure/msal-react"
import { graphGet, STATUS } from "@/lib/graph"
import { isMsalConfigured } from "@/lib/msal"

const cache = new Map()
const inflight = new Map()

export function clearMyDriveCache() {
  cache.clear()
  inflight.clear()
}

const SELECT = "id,webUrl,driveType,quota"
const EMPTY = { status: "loading", id: null, webUrl: "", driveType: "", quota: null }

function fetchMyDrive(instance, account) {
  const key = account.homeAccountId
  if (!inflight.has(key)) {
    const p = graphGet(instance, account, {
      path: `/me/drive?$select=${SELECT}`,
      scopes: ["Files.Read.All"],
      retry: 2,
    }).then((res) => {
      inflight.delete(key)
      if (res.status !== STATUS.ready)
        return {
          ...EMPTY,
          status: res.status,
          httpStatus: res.httpStatus,
          code: res.code,
          detail: res.detail,
        }
      const d = res.data ?? {}
      const value = {
        status: STATUS.ready,
        id: d.id ?? null,
        webUrl: d.webUrl ?? "",
        driveType: d.driveType ?? "",
        quota: d.quota?.total ? { used: d.quota.used ?? 0, total: d.quota.total } : null,
      }
      cache.set(key, value)
      return value
    })
    inflight.set(key, p)
  }
  return inflight.get(key)
}

export function useMyDrive({ nonce = 0 } = {}) {
  const { instance, accounts } = useMsal()
  const account = accounts[0] ?? null
  const key = account?.homeAccountId ?? ""
  const signedIn = isMsalConfigured && Boolean(account)
  const [state, setState] = useState(() => ({ key, nonce, value: cache.get(key) ?? EMPTY }))

  useEffect(() => {
    if (!signedIn) return
    const hit = cache.get(key)
    if (hit) {
      setState((s) => (s.key === key && s.value === hit ? s : { key, nonce, value: hit }))
      return
    }
    let alive = true
    fetchMyDrive(instance, account).then((value) => {
      if (alive) setState({ key, nonce, value })
    })
    return () => {
      alive = false
    }
  }, [signedIn, key, instance, account, nonce])

  if (!signedIn) return { ...EMPTY, status: STATUS.unauthenticated }
  if (state.key !== key) return EMPTY
  if (state.value.status !== STATUS.ready && state.nonce !== nonce) return EMPTY
  return state.value
}
