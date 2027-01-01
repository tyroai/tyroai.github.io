import { useEffect, useState } from "react"
import { useMsal } from "@azure/msal-react"
import { isMsalConfigured } from "@/lib/msal"
import { graphGet, STATUS } from "@/lib/graph"


const cache = new Map()
const inflight = new Map()

const managerCache = new Map()

export function clearMyProfileCache() {
  cache.clear()
  inflight.clear()
  managerCache.clear()
}

export function useMyManagerName() {
  const { instance, accounts } = useMsal()
  const account = accounts[0] ?? instance.getActiveAccount() ?? null
  const key = account?.homeAccountId ?? null
  const [name, setName] = useState(() => (key ? managerCache.get(key) ?? "" : ""))

  useEffect(() => {
    if (!isMsalConfigured || !account || !key || managerCache.has(key)) return undefined
    let cancelled = false
    graphGet(instance, account, {
      path: "/me/manager?$select=displayName",
      scopes: ["User.Read.All"],
    }).then((res) => {
      const value = res.status === STATUS.ready ? String(res.data?.displayName ?? "").trim() : ""
      if (res.status === STATUS.ready || res.httpStatus === 404) managerCache.set(key, value)
      if (!cancelled) setName(value)
    })
    return () => {
      cancelled = true
    }
  }, [account, instance, key])

  return name
}

const SELECT = [
  "displayName",
  "jobTitle",
  "department",
  "officeLocation",
  "mail",
  "mobilePhone",
  "businessPhones",
  "userPrincipalName",
].join(",")

const EMPTY = { status: STATUS.unauthenticated, details: null }

function toDetails(data) {
  if (!data) return null
  return {
    displayName: data.displayName || "",
    jobTitle: data.jobTitle || "",
    department: data.department || "",
    officeLocation: data.officeLocation || "",
    mail: data.mail || "",
    upn: data.userPrincipalName || "",
    phone: data.mobilePhone || data.businessPhones?.[0] || "",
  }
}

export function useMyProfileDetails() {
  const { instance, accounts } = useMsal()
  const account = accounts[0] ?? instance.getActiveAccount() ?? null
  const key = account?.homeAccountId ?? null

  const [state, setState] = useState(() => (key ? cache.get(key) ?? EMPTY : EMPTY))

  useEffect(() => {
    if (!isMsalConfigured || !account || !key) {
      setState(EMPTY)
      return
    }
    const cached = cache.get(key)
    if (cached) {
      setState(cached)
      return
    }
    let cancelled = false
    let promise = inflight.get(key)
    if (!promise) {
      promise = graphGet(instance, account, {
        path: `/me?$select=${SELECT}`,
        scopes: ["User.Read"],
      }).then((res) => {
        const next =
          res.status === STATUS.ready
            ? { status: STATUS.ready, details: toDetails(res.data) }
            : { status: res.status, details: null }
        cache.set(key, next)
        inflight.delete(key)
        return next
      })
      inflight.set(key, promise)
    }
    promise
      .then((next) => {
        if (!cancelled) setState(next)
      })
      .catch(() => {
        inflight.delete(key)
        if (!cancelled) setState({ status: STATUS.error, details: null })
      })
    return () => {
      cancelled = true
    }
  }, [account, instance, key])

  return state
}
