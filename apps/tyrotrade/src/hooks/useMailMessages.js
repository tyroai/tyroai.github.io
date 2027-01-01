import { useCallback, useEffect, useRef, useState } from "react"
import { useMsal } from "@azure/msal-react"
import { isMsalConfigured } from "@/lib/msal"
import { graphGet, STATUS } from "@/lib/graph"

function startOfTodayIso() {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  return d.toISOString()
}

const cache = new Map()
const TTL_MS = 2 * 60 * 1000

export function clearMailCache() {
  cache.clear()
}

export function useMailMessages(count = 10) {
  const { instance, accounts } = useMsal()
  const account = accounts[0]
  const [state, setState] = useState({ status: "loading", messages: [], unread: 0 })
  const [nonce, setNonce] = useState(0)
  const seq = useRef(0)

  const signedIn = isMsalConfigured && Boolean(account)

  useEffect(() => {
    if (!signedIn) return
    const key = `${account.homeAccountId}::${count}`
    const hit = cache.get(key)
    if (hit && Date.now() - hit.at < TTL_MS && nonce === hit.nonce) {
      setState(hit.value)
      return
    }

    let cancelled = false
    const mySeq = ++seq.current
    setState((prev) => (prev.messages.length ? prev : { status: "loading", messages: [], unread: 0 }))
    ;(async () => {
      const params = new URLSearchParams({
        $select:
          "id,subject,from,toRecipients,receivedDateTime,isRead,bodyPreview,hasAttachments,importance,webLink",
        $orderby: "receivedDateTime desc",
        $top: String(count),
      })
      const countParams = new URLSearchParams({
        $filter: `receivedDateTime ge ${startOfTodayIso()} and isRead eq false`,
        $count: "true",
        $top: "1",
        $select: "id",
      })
      const [listRes, countRes] = await Promise.all([
        graphGet(instance, account, {
          path: `/me/mailFolders/inbox/messages?${params.toString()}`,
          scopes: ["Mail.Read"],
        }),
        graphGet(instance, account, {
          path: `/me/mailFolders/inbox/messages?${countParams.toString()}`,
          scopes: ["Mail.Read"],
        }),
      ])
      if (cancelled || mySeq !== seq.current) return

      if (listRes.status !== STATUS.ready) {
        setState({ status: listRes.status, messages: [], unread: 0, error: listRes.error })
        return
      }

      const messages = (listRes.data.value ?? []).map((m) => ({
        id: m.id,
        subject: m.subject?.trim() || "",
        from: m.from?.emailAddress?.name || m.from?.emailAddress?.address || "",
        fromAddress: m.from?.emailAddress?.address ?? "",
        to: (m.toRecipients ?? [])
          .map((r) => r.emailAddress?.name || r.emailAddress?.address || "")
          .filter(Boolean),
        importance: m.importance ?? "normal",
        received: m.receivedDateTime ? new Date(m.receivedDateTime) : null,
        isRead: Boolean(m.isRead),
        preview: (m.bodyPreview ?? "").replace(/\s+/g, " ").trim(),
        hasAttachments: Boolean(m.hasAttachments),
        webLink: m.webLink ?? null,
      }))
      const todayStart = new Date(startOfTodayIso())
      const unread =
        countRes.status === STATUS.ready && typeof countRes.data["@odata.count"] === "number"
          ? countRes.data["@odata.count"]
          : messages.filter((m) => !m.isRead && m.received && m.received >= todayStart).length

      const value = { status: STATUS.ready, messages, unread }
      cache.set(key, { at: Date.now(), value, nonce })
      setState(value)
    })()

    return () => {
      cancelled = true
    }
  }, [instance, account, signedIn, count, nonce])

  const refresh = useCallback(() => setNonce((n) => n + 1), [])
  if (!signedIn) return { status: STATUS.unauthenticated, messages: [], unread: 0, refresh }
  return { ...state, refresh }
}
