import { useEffect, useMemo, useSyncExternalStore } from "react"
import { useMsal } from "@azure/msal-react"
import { peekSelfService } from "@/hooks/useSelfService"
import { diffStatuses, freshNews, longWaiting } from "./lib/requestWatch"
import { parseSeen, readSeenRaw, subscribeSeen } from "./lib/noteSeen"

const KEY = "tyro-ss-watch-v1"
const none = () => ""

function readStore() {
  try {
    const v = JSON.parse(window.localStorage.getItem(KEY) ?? "{}")
    return v && typeof v === "object" ? v : {}
  } catch {
    return {}
  }
}

export function useRequestWatch(leaves, nowMs) {
  const { accounts } = useMsal()
  const account = accounts[0]
  const seenRaw = useSyncExternalStore(subscribeSeen, readSeenRaw, none)

  const full = peekSelfService(account, { stale: true })
  const expenses = full?.status === "ready" ? full.data?.expenses : null
  const advances = full?.status === "ready" ? full.data?.advances : null
  const records = useMemo(() => {
    const out = []
    for (const l of leaves ?? []) out.push({ ...l, kind: "leave" })
    for (const e of expenses ?? []) out.push({ ...e, kind: "expense" })
    for (const a of advances ?? []) out.push({ ...a, kind: "advance" })
    return out.filter((r) => r.id && r.statusKind)
  }, [leaves, expenses, advances])

  const minute = Math.floor(nowMs / 60_000)
  const store = useMemo(
    () =>
      records.length ? diffStatuses(readStore(), records, minute * 60_000).store : readStore(),
    [records, minute],
  )
  useEffect(() => {
    if (!records.length) return
    try {
      window.localStorage.setItem(KEY, JSON.stringify(store))
    } catch {
    }
  }, [store, records])

  return useMemo(() => {
    const now = minute * 60_000
    const seen = parseSeen(seenRaw)
    return {
      news: freshNews(store, records, seen, now),
      waiting: longWaiting(store, records, now),
    }
  }, [store, records, seenRaw, minute])
}
