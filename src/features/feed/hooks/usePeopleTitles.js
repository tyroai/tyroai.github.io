import { useEffect, useState } from "react"
import { useMsal } from "@azure/msal-react"
import { foldTr } from "@/lib/feed"
import { FEED } from "@/lib/feedPolicy"
import { graphGet, STATUS } from "@/lib/graph"
import { isMsalConfigured } from "@/lib/msal"
import { directorySearchTerm } from "@/lib/personDirectory"
import { onSessionClear } from "@/lib/sessionCache"


const cache = new Map()
const inflight = new Map()

export function clearPeopleTitleCache() {
  cache.clear()
  inflight.clear()
}
onSessionClear(clearPeopleTitleCache)

const searchTerm = directorySearchTerm

async function lookup(instance, account, name) {
  const term = searchTerm(name)
  if (!term) return null
  const res = await graphGet(instance, account, {
    path: `/users?$search=${encodeURIComponent(`"displayName:${term}"`)}&$select=displayName,jobTitle&$top=25`,
    scopes: ["User.Read.All"],
    headers: { ConsistencyLevel: "eventual" },
  })
  if (res.status !== STATUS.ready) return null
  const wanted = foldTr(name)
  const hits = (res.data?.value ?? []).filter((u) => foldTr(u.displayName ?? "") === wanted)
  if (hits.length !== 1) return null
  const title = String(hits[0].jobTitle ?? "").trim()
  return title || null
}

export function usePeopleTitles(names) {
  const { instance, accounts } = useMsal()
  const account = accounts[0]
  const key = names.join("|")
  const [titles, setTitles] = useState(() => new Map())

  useEffect(() => {
    if (!FEED.people.titles || !isMsalConfigured || !account || !key) return
    let cancelled = false
    const wanted = key.split("|").filter(Boolean)
    ;(async () => {
      await Promise.all(
        wanted.map(async (name) => {
          const k = foldTr(name)
          if (cache.has(k)) return
          if (!inflight.has(k))
            inflight.set(
              k,
              lookup(instance, account, name).catch(() => null),
            )
          const value = await inflight.get(k)
          inflight.delete(k)
          cache.set(k, value)
        }),
      )
      if (cancelled) return
      const next = new Map()
      for (const name of wanted) {
        const value = cache.get(foldTr(name))
        if (value) next.set(name, value)
      }
      setTitles(next)
    })()
    return () => {
      cancelled = true
    }
  }, [key, account, instance])

  return titles
}
