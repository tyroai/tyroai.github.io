import { ensureMsalInitialized } from "@/lib/msal"


export const GRAPH_BASE = "https://graph.microsoft.com/v1.0"

export const STATUS = {
  ready: "ready",
  denied: "denied",
  error: "error",
  unauthenticated: "unauthenticated",
}

export async function graphGet(instance, account, { path, scopes, headers = {} }) {
  if (!instance || !account) return { status: STATUS.unauthenticated }

  let token
  try {
    await ensureMsalInitialized()
    const resp = await instance.acquireTokenSilent({ scopes, account })
    token = resp.accessToken
  } catch (err) {
    const code = err?.errorCode ?? err?.name ?? "interaction_required"
    console.warn(
      `[graph] silent token for ${scopes.join(", ")} failed: ${code}`,
      err?.message ?? "",
    )
    return { status: STATUS.denied, error: code }
  }

  let res
  try {
    const url = path.startsWith("http") ? path : `${GRAPH_BASE}${path}`
    res = await fetch(url, {
      headers: { Authorization: `Bearer ${token}`, ...headers },
    })
  } catch (err) {
    return { status: STATUS.error, error: err?.message ?? "network" }
  }

  if (res.status === 401 || res.status === 403) {
    return { status: STATUS.denied, httpStatus: res.status }
  }
  if (!res.ok) {
    return { status: STATUS.error, httpStatus: res.status }
  }

  try {
    return { status: STATUS.ready, data: await res.json() }
  } catch {
    return { status: STATUS.error, error: "parse" }
  }
}

export async function graphPost(instance, account, { path, scopes, body }) {
  if (!instance || !account) return { status: STATUS.unauthenticated }
  let token
  try {
    await ensureMsalInitialized()
    const resp = await instance.acquireTokenSilent({ scopes, account })
    token = resp.accessToken
  } catch (err) {
    const code = err?.errorCode ?? err?.name ?? "interaction_required"
    console.warn(`[graph] silent token for ${scopes.join(", ")} failed: ${code}`, err?.message ?? "")
    return { status: STATUS.denied, error: code }
  }
  let res
  try {
    res = await fetch(`${GRAPH_BASE}${path}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify(body),
    })
  } catch (err) {
    return { status: STATUS.error, error: err?.message ?? "network" }
  }
  if (res.status === 401 || res.status === 403) return { status: STATUS.denied, httpStatus: res.status }
  if (!res.ok) return { status: STATUS.error, httpStatus: res.status }
  try {
    return { status: STATUS.ready, data: await res.json() }
  } catch {
    return { status: STATUS.error, error: "parse" }
  }
}

export async function graphPostNoContent(instance, account, { path, scopes, body }) {
  if (!instance || !account) return { status: STATUS.unauthenticated }
  let token
  try {
    await ensureMsalInitialized()
    const resp = await instance.acquireTokenSilent({ scopes, account })
    token = resp.accessToken
  } catch (err) {
    const code = err?.errorCode ?? err?.name ?? "interaction_required"
    console.warn(`[graph] silent token for ${scopes.join(", ")} failed: ${code}`, err?.message ?? "")
    return { status: STATUS.denied, error: code }
  }
  let res
  try {
    res = await fetch(`${GRAPH_BASE}${path}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify(body),
    })
  } catch (err) {
    return { status: STATUS.error, error: err?.message ?? "network" }
  }
  if (res.status === 401 || res.status === 403) return { status: STATUS.denied, httpStatus: res.status }
  if (!res.ok) {
    let detail = ""
    try {
      const j = await res.json()
      detail = j?.error?.message ?? ""
    } catch {
    }
    return { status: STATUS.error, httpStatus: res.status, error: detail }
  }
  return { status: STATUS.ready }
}

export async function graphGetBinary(instance, account, { path, scopes }) {
  if (!instance || !account) return { status: STATUS.unauthenticated }
  let token
  try {
    await ensureMsalInitialized()
    const resp = await instance.acquireTokenSilent({ scopes, account })
    token = resp.accessToken
  } catch (err) {
    return { status: STATUS.denied, error: err?.errorCode ?? "interaction_required" }
  }
  try {
    const res = await fetch(`${GRAPH_BASE}${path}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
    if (res.status === 401 || res.status === 403) return { status: STATUS.denied, httpStatus: res.status }
    if (!res.ok) return { status: STATUS.error, httpStatus: res.status }
    return { status: STATUS.ready, data: await res.arrayBuffer() }
  } catch (err) {
    return { status: STATUS.error, error: err?.message ?? "network" }
  }
}

export async function requestGraphScopes(instance, account, scopes) {
  try {
    await ensureMsalInitialized()
    await instance.acquireTokenPopup({ scopes, account })
    return true
  } catch (err) {
    const code = err?.errorCode ?? ""
    if (code === "popup_window_error" || code === "empty_window_error") {
      try {
        await instance.acquireTokenRedirect({ scopes, account })
        return false
      } catch (redirectErr) {
        console.warn("[graph] redirect consent failed:", redirectErr?.errorCode ?? redirectErr?.message)
        return false
      }
    }
    console.warn(`[graph] interactive consent for ${scopes.join(", ")} failed:`, code || err?.message)
    return false
  }
}

export function browserTimeZone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"
  } catch {
    return "UTC"
  }
}

export function parseGraphDateTime(value) {
  if (!value?.dateTime) return null
  const raw = value.dateTime
  const isUtc = (value.timeZone ?? "").toUpperCase() === "UTC"
  const d = new Date(isUtc && !/[zZ]|[+-]\d{2}:\d{2}$/.test(raw) ? `${raw}Z` : raw)
  return Number.isNaN(d.getTime()) ? null : d
}
