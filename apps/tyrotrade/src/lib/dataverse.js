import { InteractionRequiredAuthError } from "@azure/msal-browser"
import { msalInstance, dataverseRequest, DATAVERSE_URL } from "./msal"
import { dvFetch, dvViaApi } from "./dvTransport"

const API_BASE = `${DATAVERSE_URL}/api/data/v9.2`

export const DV_SESSION_EXPIRED = "session-expired"
export const DV_FORBIDDEN = "forbidden"
const TABLE = "tyro_launcherapps"

export const TYPE_AGENT = 100000000
export const TYPE_AI_APP = 100000001
export const TYPE_BUSINESS_APP = 100000002

export function isGuid(value) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    String(value ?? ""),
  )
}

async function getToken() {
  const account = msalInstance.getActiveAccount()
  if (!account) throw new Error("No active MSAL account")
  try {
    const result = await msalInstance.acquireTokenSilent({
      ...dataverseRequest,
      account,
    })
    return result.accessToken
  } catch (err) {
    if (err instanceof InteractionRequiredAuthError) {
      const wrapped = new Error(
        "Dataverse session expired — sign out and sign in again to reconnect.",
        { cause: err },
      )
      wrapped.code = DV_SESSION_EXPIRED
      throw wrapped
    }
    throw err
  }
}

async function raw(path, init = {}) {
  const token = dvViaApi() ? "" : await getToken()
  const res = await dvFetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/json",
      "OData-MaxVersion": "4.0",
      "OData-Version": "4.0",
      "Content-Type": "application/json; charset=utf-8",
      ...(init.headers || {}),
    },
  })
  if (!res.ok) {
    const text = await res.text().catch(() => "")
    const err = new Error(`Dataverse ${res.status}: ${text || res.statusText}`)
    if (res.status === 401) err.code = DV_SESSION_EXPIRED
    else if (res.status === 403) err.code = DV_FORBIDDEN
    throw err
  }
  return res
}

async function api(path, init = {}) {
  const res = await raw(path, init)
  if (res.status === 204) return null
  return res.json()
}


function rowToAgent(r) {
  return {
    id: r.tyro_launcherappid,
    name: r.tyro_name ?? "",
    description: r.tyro_description ?? "",
    tenantId: r.tyro_tenantid ?? "",
    clientId: r.tyro_clientid ?? "",
    agentId: r.tyro_agentid ?? "",
    iconName: r.tyro_iconname ?? "",
    logo: null,
  }
}

function rowToApp(r) {
  return {
    id: r.tyro_launcherappid,
    name: r.tyro_name ?? "",
    description: r.tyro_description ?? "",
    url: r.tyro_url ?? "#",
    iconName: r.tyro_iconname ?? "",
    logo: null,
  }
}


export async function fetchAllItems() {
  const select = [
    "tyro_launcherappid",
    "tyro_name",
    "tyro_type",
    "tyro_description",
    "tyro_url",
    "tyro_tenantid",
    "tyro_clientid",
    "tyro_agentid",
    "tyro_iconname",
    "tyro_sortorder",
    "tyro_isactive",
  ].join(",")
  const data = await api(
    `/${TABLE}?$select=${select}&$filter=tyro_isactive eq true&$orderby=tyro_sortorder`,
  )
  const rows = data.value || []
  return {
    agents: rows.filter((r) => r.tyro_type === TYPE_AGENT).map(rowToAgent),
    aiApps: rows.filter((r) => r.tyro_type === TYPE_AI_APP).map(rowToApp),
    businessApps: rows.filter((r) => r.tyro_type === TYPE_BUSINESS_APP).map(rowToApp),
  }
}

export const dvApi = api

export const dvRaw = raw

export async function dvBatch(requests, onProgress) {
  const PART = 1000
  const CRLF = "\r\n"
  for (let start = 0; start < requests.length; start += PART) {
    const chunk = requests.slice(start, start + PART)
    const batch = `batch_${crypto.randomUUID()}`
    const set = `changeset_${crypto.randomUUID()}`
    const parts = chunk.map((r, i) => [
      `--${set}`,
      "Content-Type: application/http",
      "Content-Transfer-Encoding: binary",
      `Content-ID: ${i + 1}`,
      "",
      `${r.method} ${API_BASE}${r.path} HTTP/1.1`,
      "Content-Type: application/json; charset=utf-8",
      "",
      r.body ? JSON.stringify(r.body) : "",
    ].join(CRLF))
    const body = [
      `--${batch}`,
      `Content-Type: multipart/mixed; boundary=${set}`,
      "",
      parts.join(CRLF),
      `--${set}--`,
      `--${batch}--`,
      "",
    ].join(CRLF)
    const res = await raw("/$batch", {
      method: "POST",
      headers: { "Content-Type": `multipart/mixed; boundary=${batch}` },
      body,
    })
    const text = await res.text()
    const failed = [...text.matchAll(/HTTP\/1\.1 (\d{3})/g)].find((m) => Number(m[1]) >= 400)
    if (failed) {
      const msg = text.match(/"message"\s*:\s*"([^"]+)"/)?.[1] ?? `HTTP ${failed[1]}`
      throw new Error(`Dataverse toplu yazma düştü (${start + 1}-${start + chunk.length}): ${msg}`)
    }
    onProgress?.(start + chunk.length)
  }
}
