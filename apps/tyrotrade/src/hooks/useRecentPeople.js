import { useEffect, useReducer, useState } from "react"
import { useMsal } from "@azure/msal-react"
import { isMsalConfigured } from "@/lib/msal"
import { graphGet, STATUS } from "@/lib/graph"

const TOP = 100
let cache = null
let inflight = null

const PEOPLE_SCOPES = ["People.Read"]
let peopleDenied = false
const searchCache = new Map()

export function clearRecentPeopleCache() {
  cache = null
  inflight = null
  peopleDenied = false
  searchCache.clear()
}

function collect(seen, addr) {
  const a = addr?.emailAddress ?? addr
  const email = a?.address
  if (!email || !email.includes("@")) return
  const key = email.toLowerCase()
  if (seen.has(key)) return
  seen.set(key, { name: a.name || email, address: email })
}

function collectAll(seen, list) {
  for (const r of list ?? []) collect(seen, r)
}

export function useRecentPeople(enabled = true) {
  const { instance, accounts } = useMsal()
  const account = accounts[0] ?? null
  const [people, setPeople] = useState(() => cache ?? [])

  useEffect(() => {
    if (!enabled || cache || !isMsalConfigured || !account) return
    let alive = true
    inflight ??= (async () => {
      const [sent, inbox, events] = await Promise.all([
        graphGet(instance, account, {
          path: `/me/mailFolders/sentitems/messages?$select=toRecipients,ccRecipients&$top=${TOP}`,
          scopes: ["Mail.Read"],
        }),
        graphGet(instance, account, {
          path: `/me/mailFolders/inbox/messages?$select=from,toRecipients,ccRecipients&$top=${TOP}`,
          scopes: ["Mail.Read"],
        }),
        graphGet(instance, account, {
          path: `/me/events?$select=organizer,attendees&$top=${TOP}&$orderby=start/dateTime desc`,
          scopes: ["Calendars.Read"],
        }),
      ])
      const ready = (r) => r.status === STATUS.ready
      if (!ready(sent) && !ready(inbox) && !ready(events)) {
        inflight = null
        return []
      }
      const seen = new Map()
      if (ready(sent)) {
        for (const m of sent.data?.value ?? []) {
          collectAll(seen, m?.toRecipients)
          collectAll(seen, m?.ccRecipients)
        }
      }
      if (ready(inbox)) {
        for (const m of inbox.data?.value ?? []) {
          collect(seen, m?.from)
          collectAll(seen, m?.toRecipients)
          collectAll(seen, m?.ccRecipients)
        }
      }
      if (ready(events)) {
        for (const e of events.data?.value ?? []) {
          collect(seen, e?.organizer)
          collectAll(
            seen,
            (e?.attendees ?? []).filter((a) => a?.type !== "resource"),
          )
        }
      }
      const me = account.username || ""
      const meKey = me.toLowerCase()
      if (me.includes("@")) {
        const mine = seen.get(meKey)
        seen.delete(meKey)
        seen.set(meKey, mine ?? { name: account.name || me, address: me })
      }
      cache = [...seen.values()]
      return cache
    })()
    inflight.then((list) => {
      if (alive) setPeople(list)
    })
    return () => {
      alive = false
    }
  }, [enabled, account, instance])

  return people
}

export function usePeopleSearch(query, enabled = true) {
  const { instance, accounts } = useMsal()
  const account = accounts[0] ?? null
  const [, bump] = useReducer((n) => n + 1, 0)
  const q = String(query || "").trim()
  const key = q.toLocaleLowerCase("tr")
  const active = enabled && q.length >= 2 && isMsalConfigured && !!account

  useEffect(() => {
    if (!active || peopleDenied || searchCache.has(key)) return
    let alive = true
    const timer = setTimeout(async () => {
      const res = await graphGet(instance, account, {
        path:
          `/me/people?$search=${encodeURIComponent(`"${q}"`)}&$top=8` +
          `&$select=displayName,scoredEmailAddresses,userPrincipalName,personType`,
        scopes: PEOPLE_SCOPES,
        headers: { "X-PeopleQuery-QuerySources": "Mailbox,Directory" },
      })
      if (res.status === STATUS.denied) {
        peopleDenied = true
        return
      }
      const list = []
      if (res.status === STATUS.ready) {
        for (const p of res.data?.value ?? []) {
          if (p?.personType?.class && p.personType.class !== "Person") continue
          const address = p?.scoredEmailAddresses?.[0]?.address || p?.userPrincipalName
          if (!address || !address.includes("@")) continue
          list.push({ name: p.displayName || address, address })
        }
      }
      searchCache.set(key, list)
      if (alive) bump()
    }, 250)
    return () => {
      alive = false
      clearTimeout(timer)
    }
  }, [active, key, q, instance, account])

  return active ? searchCache.get(key) ?? [] : []
}
