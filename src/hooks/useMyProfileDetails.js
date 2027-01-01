import { useEffect, useState } from "react"
import { useMsal } from "@azure/msal-react"
import { isMsalConfigured } from "@/lib/msal"
import { errorCause } from "@/lib/errorCause"
import { graphGet, STATUS } from "@/lib/graph"
import { onSessionClear } from "@/lib/sessionCache"


const cache = new Map()
const inflight = new Map()

export function clearMyProfileCache() {
  cache.clear()
  inflight.clear()
}
onSessionClear(clearMyProfileCache)

const BASE_SELECT = [
  "displayName",
  "jobTitle",
  "department",
  "officeLocation",
  "mail",
  "mobilePhone",
  "businessPhones",
  "userPrincipalName",
].join(",")
const SELECT = `${BASE_SELECT},givenName,companyName,employeeId,employeeType,employeeHireDate`

const EMPTY = { status: STATUS.unauthenticated, details: null }

const text = (v) => String(v ?? "").trim()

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
    givenName: text(data.givenName),
    companyName: text(data.companyName),
    employeeId: text(data.employeeId),
    employeeType: text(data.employeeType),
    employeeHireDate: text(data.employeeHireDate),
  }
}

async function fetchMe(instance, account) {
  const res = await graphGet(instance, account, {
    path: `/me?$select=${SELECT}`,
    scopes: ["User.Read"],
  })
  if (res.status !== STATUS.error || res.httpStatus !== 400) return res
  return graphGet(instance, account, { path: `/me?$select=${BASE_SELECT}`, scopes: ["User.Read"] })
}

export function useMyProfileDetails() {
  const { instance, accounts } = useMsal()
  const account = accounts[0] ?? instance.getActiveAccount() ?? null
  const key = account?.homeAccountId ?? null

  const [state, setState] = useState(() => (key ? (cache.get(key) ?? EMPTY) : EMPTY))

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
      promise = fetchMe(instance, account).then((res) => {
        const next =
          res.status === STATUS.ready
            ? { status: STATUS.ready, details: toDetails(res.data) }
            : { status: res.status, details: null, detail: res.detail }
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
      .catch((err) => {
        inflight.delete(key)
        if (!cancelled)
          setState({ status: STATUS.error, details: null, detail: errorCause("graph", err) })
      })
    return () => {
      cancelled = true
    }
  }, [account, instance, key])

  return state
}
