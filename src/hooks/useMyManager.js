import { useEffect, useState, useSyncExternalStore } from "react"
import { useMsal } from "@azure/msal-react"
import {
  isTeamMember,
  MEMBER_SELECT,
  MEMBER_SELECT_BASIC,
  memberFromGraph,
  rejectedSelect,
} from "@/lib/directReports"
import { graphGet, STATUS } from "@/lib/graph"
import { createSessionCache } from "@/lib/sessionCache"

const path = (select) => `/me/manager?$select=${select}`
const SCOPES = ["User.Read.All"]

const cache = createSessionCache({ name: "myManager" })
const listeners = new Set()
let version = 0
const subscribe = (listener) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}
const currentVersion = () => version

export function clearMyManagerCache() {
  cache.clear()
}

export function managerFromGraph(data) {
  const address = String(data?.mail || data?.userPrincipalName || "")
    .trim()
    .toLowerCase()
  if (!address) return null
  const text = (v) => String(v ?? "").trim() || null
  return {
    name: text(data?.displayName) || address,
    title: text(data?.jobTitle),
    address,
    personnel: text(data?.employeeId),
    department: text(data?.department),
  }
}

const NO_MANAGER = { status: STATUS.ready, manager: null, member: null, managerId: null }

export async function fetchMyManager(instance, account) {
  let res = await graphGet(instance, account, { path: path(MEMBER_SELECT), scopes: SCOPES })
  if (rejectedSelect(res))
    res = await graphGet(instance, account, { path: path(MEMBER_SELECT_BASIC), scopes: SCOPES })
  if (res.status === STATUS.ready) {
    const manager = managerFromGraph(res.data)
    if (!manager) return NO_MANAGER
    return {
      status: STATUS.ready,
      manager,
      member: isTeamMember(res.data) ? memberFromGraph(res.data) : null,
      managerId: String(res.data?.id ?? "").trim() || null,
    }
  }
  if (res.httpStatus === 404) return NO_MANAGER
  return { status: res.status, manager: null, member: null, managerId: null }
}

function load(instance, account) {
  const key = account.homeAccountId
  return cache.dedupe(key, (commit) =>
    fetchMyManager(instance, account).then((value) => {
      if (value.status === STATUS.ready && commit(value)) {
        version += 1
        for (const listener of listeners) listener()
      }
      return value
    }),
  )
}

const LOADING = { status: "loading", manager: null, member: null, managerId: null }

export function useMyManagerState(enabled = true, attempt = 0) {
  const { instance, accounts } = useMsal()
  const account = accounts[0] ?? null
  const key = account?.homeAccountId ?? null
  const [state, setState] = useState(null)
  useSyncExternalStore(subscribe, currentVersion)

  useEffect(() => {
    if (!enabled || !account || cache.has(key)) return undefined
    let alive = true
    load(instance, account).then((value) => alive && setState({ key, value }))
    return () => {
      alive = false
    }
  }, [enabled, instance, account, key, attempt])

  if (!key) return { ...LOADING, status: STATUS.unauthenticated }
  return cache.get(key) ?? (state?.key === key ? state.value : null) ?? LOADING
}
