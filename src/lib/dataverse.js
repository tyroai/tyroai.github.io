import { adminDv, tyroCall } from "./tyroService"

export const DV_SESSION_EXPIRED = "session-expired"
export const DV_FORBIDDEN = "forbidden"
const TABLE = "tyro_launcherapps"

export const TYPE_AGENT = 100000000
export const TYPE_AI_APP = 100000001
export const TYPE_BUSINESS_APP = 100000002

const COLLECTION_TO_TYPE = {
  agents: TYPE_AGENT,
  aiApps: TYPE_AI_APP,
  businessApps: TYPE_BUSINESS_APP,
}

export function isGuid(value) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(value ?? ""))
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
    sortOrder: typeof r.tyro_sortorder === "number" ? r.tyro_sortorder : null,
    isActive: r.tyro_isactive !== false,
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
    sortOrder: typeof r.tyro_sortorder === "number" ? r.tyro_sortorder : null,
    isActive: r.tyro_isactive !== false,
    logo: null,
  }
}

function agentToRow(item) {
  return {
    tyro_name: item.name ?? "",
    tyro_type: TYPE_AGENT,
    tyro_description: item.description ?? "",
    tyro_tenantid: item.tenantId ?? "",
    tyro_clientid: item.clientId ?? "",
    tyro_agentid: item.agentId ?? "",
    tyro_iconname: item.iconName ?? "",
    ...(Number.isFinite(item.sortOrder) ? { tyro_sortorder: item.sortOrder } : {}),
    tyro_isactive: item.isActive !== false,
  }
}

function appToRow(item, type) {
  return {
    tyro_name: item.name ?? "",
    tyro_type: type,
    tyro_description: item.description ?? "",
    tyro_url: item.url ?? "#",
    tyro_iconname: item.iconName ?? "",
    ...(Number.isFinite(item.sortOrder) ? { tyro_sortorder: item.sortOrder } : {}),
    tyro_isactive: item.isActive !== false,
  }
}


export async function fetchAllItems() {
  const data = await tyroCall("catalog")
  const rows = data.value || []
  return {
    agents: rows.filter((r) => r.tyro_type === TYPE_AGENT).map(rowToAgent),
    aiApps: rows.filter((r) => r.tyro_type === TYPE_AI_APP).map(rowToApp),
    businessApps: rows.filter((r) => r.tyro_type === TYPE_BUSINESS_APP).map(rowToApp),
  }
}

export async function createItem(collection, item) {
  const type = COLLECTION_TO_TYPE[collection]
  const row = collection === "agents" ? agentToRow(item) : appToRow(item, type)
  const created = await adminDv(`/${TABLE}`, {
    method: "POST",
    body: JSON.stringify(row),
    headers: { Prefer: "return=representation" },
  })
  const mapped = collection === "agents" ? rowToAgent(created) : rowToApp(created)
  return { ...mapped, logo: item.logo ?? null }
}

export async function updateItem(collection, item) {
  const type = COLLECTION_TO_TYPE[collection]
  const row = collection === "agents" ? agentToRow(item) : appToRow(item, type)
  const updated = await adminDv(`/${TABLE}(${item.id})`, {
    method: "PATCH",
    body: JSON.stringify(row),
    headers: { Prefer: "return=representation" },
  })
  if (!updated) return { ...item }
  const mapped = collection === "agents" ? rowToAgent(updated) : rowToApp(updated)
  return { ...mapped, logo: item.logo ?? null }
}

export async function updateSortOrder(id, sortOrder) {
  await adminDv(`/${TABLE}(${id})`, {
    method: "PATCH",
    body: JSON.stringify({ tyro_sortorder: sortOrder }),
  })
}

export async function updateActive(id, isActive) {
  await adminDv(`/${TABLE}(${id})`, {
    method: "PATCH",
    body: JSON.stringify({ tyro_isactive: Boolean(isActive) }),
  })
}

export async function deleteItem(id) {
  await adminDv(`/${TABLE}(${id})`, { method: "DELETE" })
}
