import { useEffect, useState } from "react"
import { useMsal } from "@azure/msal-react"
import { graphGet, STATUS } from "@/lib/graph"
import { shareId } from "@/features/feed/lib/shareId"
import { onSessionClear } from "@/lib/sessionCache"


export { shareId } from "@/features/feed/lib/shareId"

const cache = new Map()

export function clearSharedFolderCache() {
  cache.clear()
}
onSessionClear(clearSharedFolderCache)

function toRow(item) {
  return {
    id: item.id,
    name: item.name,
    isFolder: Boolean(item.folder),
    childCount: item.folder?.childCount ?? null,
    size: item.size ?? null,
    url: item.webUrl ?? null,
    driveId: item.parentReference?.driveId ?? null,
  }
}

async function fetchChildren(instance, account, { url, driveId, itemId }) {
  const path = url
    ? `/shares/${shareId(url)}/driveItem?$expand=children($select=id,name,folder,size,webUrl,parentReference)`
    : `/drives/${driveId}/items/${itemId}/children?$select=id,name,folder,size,webUrl,parentReference&$top=200`

  let last = null
  for (const scopes of [["Files.Read.All"], ["Sites.Read.All"]]) {
    const res = await graphGet(instance, account, { path, scopes })
    last = res
    if (res.status === STATUS.ready) {
      const raw = url ? (res.data?.children ?? []) : (res.data?.value ?? [])
      const self = url ? res.data : null
      return {
        status: STATUS.ready,
        rows: raw.map(toRow),
        driveId:
          self?.parentReference?.driveId ?? raw[0]?.parentReference?.driveId ?? driveId ?? null,
      }
    }
    if (res.status !== STATUS.denied)
      return { status: res.status, rows: [], error: res.error, detail: res.detail }
  }
  return { status: STATUS.denied, rows: [], detail: last?.detail }
}

export function useSharedFolder(target) {
  const { instance, accounts } = useMsal()
  const account = accounts[0]
  const key = target ? (target.url ?? `${target.driveId}/${target.itemId}`) : null
  const [state, setState] = useState(() =>
    key && cache.has(key) ? cache.get(key) : { status: "loading", rows: [] },
  )

  useEffect(() => {
    if (!key) return
    if (cache.has(key)) {
      setState(cache.get(key))
      return
    }
    let alive = true

    setState({ status: "loading", rows: [] })
    fetchChildren(instance, account, target).then((res) => {
      if (res.status === STATUS.ready) cache.set(key, res)
      if (alive) setState(res)
    })
    return () => {
      alive = false
    }
  }, [key, account])

  return state
}
