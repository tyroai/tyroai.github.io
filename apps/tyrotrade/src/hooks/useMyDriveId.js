import { useEffect, useState } from "react"
import { useMsal } from "@azure/msal-react"
import { graphGet, STATUS } from "@/lib/graph"
import { isMsalConfigured } from "@/lib/msal"
import { FILES_SCOPES } from "@/hooks/useDriveItems"

let cache = null
let inflight = null

export function clearMyDriveIdCache() {
  cache = null
  inflight = null
}

export function useMyDriveId() {
  const { instance, accounts } = useMsal()
  const account = accounts[0] ?? null
  const [id, setId] = useState(() => cache)

  useEffect(() => {
    if (cache || !isMsalConfigured || !account) return
    let alive = true
    inflight ??= graphGet(instance, account, { path: "/me/drive?$select=id", scopes: FILES_SCOPES })
      .then((res) => {
        if (res.status !== STATUS.ready) {
          inflight = null
          return null
        }
        cache = res.data?.id ?? null
        return cache
      })
    inflight.then((v) => {
      if (alive) setId(v)
    })
    return () => {
      alive = false
    }
  }, [account, instance])

  return id
}
