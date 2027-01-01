import { useEffect, useState } from "react"
import { useMsal } from "@azure/msal-react"
import { graphGet, STATUS } from "@/lib/graph"
import { isMsalConfigured } from "@/lib/msal"
import { metaFor, rememberMeta } from "@/lib/filesNav"

export function useLocationMeta(loc, nonce = 0) {
  const { instance, accounts } = useMsal()
  const account = accounts[0] ?? null
  const token = loc?.token ?? ""
  const needs = loc && ["folder", "drive", "site"].includes(loc.kind)
  const [state, setState] = useState({ token: "", nonce: 0, value: null })

  useEffect(() => {
    if (!needs || !isMsalConfigured || !account) return
    const seeded = metaFor(token)
    if (seeded?.webUrl) return
    let alive = true
    const req =
      loc.kind === "folder"
        ? {
            path: `/drives/${loc.driveId}/items/${loc.itemId}?$select=id,name,webUrl,parentReference`,
            scopes: ["Files.Read.All"],
          }
        : loc.kind === "drive"
          ? {
              path: `/drives/${loc.driveId}?$select=id,name,webUrl,driveType`,
              scopes: ["Files.Read.All"],
            }
          : {
              path: `/sites/${loc.siteId}?$select=id,displayName,webUrl`,
              scopes: ["Sites.Read.All"],
            }
    graphGet(instance, account, { ...req, retry: 1 }).then((res) => {
      if (!alive) return
      if (res.status !== STATUS.ready) {
        setState({
          token,
          nonce,
          value: { status: res.status, httpStatus: res.httpStatus, detail: res.detail },
        })
        return
      }
      const d = res.data ?? {}
      const meta = {
        name: d.displayName ?? d.name ?? "",
        webUrl: d.webUrl ?? "",
        parentId: d.parentReference?.id ?? null,
        isRoot: loc.kind === "folder" && !d.parentReference?.path?.includes(":/"),
      }
      rememberMeta(token, meta)
      setState({ token, nonce, value: { status: STATUS.ready, ...meta } })
    })
    return () => {
      alive = false
    }
  }, [needs, token, instance, account, nonce])

  if (!loc) return null
  const seeded = metaFor(token)
  if (seeded?.webUrl) return { status: STATUS.ready, ...seeded }
  if (!needs) return null
  if (
    state.token === token &&
    state.value &&
    (state.value.status === STATUS.ready || state.nonce === nonce)
  )
    return state.value
  return { status: "loading", ...(seeded ?? {}) }
}
