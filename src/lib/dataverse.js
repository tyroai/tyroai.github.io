// Katalog tablosu (`tyro_launcherapps`) — tarayıcı Dataverse'e kendi belirteciyle GİTMEZ: okuma
// görevlinin `catalog` ucundan, yönetici yazmaları `admin` ucundan (`api/tyro`, ADR 0016).
import { adminDv, tyroCall } from "./tyroService"

/**
 * Hatanın KULLANICIYA ne dediğini ayıran kod.
 *
 *   session-expired  çözüm KULLANICIDA: çıkış yap, tekrar gir
 *   forbidden        çözüm YÖNETİCİDE: Dataverse yetkisi
 *   (kodsuz)         ağ/bilinmeyen — liste son bilinen hâlinde kalır
 */
export const DV_SESSION_EXPIRED = "session-expired"
export const DV_FORBIDDEN = "forbidden"
const TABLE = "tyro_launcherapps" // entity-set name (plural)

// tyro_type choice values — match scripts/import_seed_data.py
export const TYPE_AGENT = 100000000
export const TYPE_AI_APP = 100000001
export const TYPE_BUSINESS_APP = 100000002

const COLLECTION_TO_TYPE = {
  agents: TYPE_AGENT,
  aiApps: TYPE_AI_APP,
  businessApps: TYPE_BUSINESS_APP,
}

// Dataverse record ids are GUIDs. Client-generated fallback ids (makeId) and the
// static seed ids are NOT — using one as an OData key (PATCH/DELETE) returns 400.
// Used to decide create-vs-update and to skip remote calls on local-only rows.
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
    // Display order, as stored. Read so a reorder can PATCH only the rows
    // whose position actually changed, and so an edit round-trip doesn't lose
    // the value from local state.
    sortOrder: typeof r.tyro_sortorder === "number" ? r.tyro_sortorder : null,
    // Shown or switched off. `!== false` rather than `=== true`: a row created
    // before this column was populated comes back null, and a null must read
    // as VISIBLE — the alternative is a catalog that silently empties itself.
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

// `tyro_sortorder` is written ONLY when the item carries a number, and is
// left out of the payload otherwise. That absence is load-bearing: an edit
// PATCHes the whole row, so a hardcoded `?? 0` here would silently reset the
// order every time someone fixed a typo in a description.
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
    // NOT a hardcoded `true`. An edit PATCHes the whole row, so pinning this
    // would switch a hidden entry back on the next time someone corrected its
    // description. New items carry no flag and default to visible.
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

// ---- public API ----

export async function fetchAllItems() {
  // Switched-off rows are fetched too, NOT filtered server-side: Settings has
  // to draw them (unchecked) or there would be no way to switch one back on.
  // Consumers get the filtered list from ConfigProvider instead.
  // Görevliden (`api/tyro` › catalog): tarayıcı katalog tablosuna kendi belirteciyle gitmez.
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
  // tyro_logo is a Dataverse *file* column and can't be written via the entity JSON,
  // so the server row always comes back with logo:null. Carry the client's uploaded
  // logo forward so it survives in local state + cache (see ConfigProvider merge).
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
  // Return authoritative server fields when the PATCH echoed the row; fall back to
  // the local item if the server answered 204. Either way preserve the client logo
  // (tyro_logo is a file column the entity JSON can't set — see createItem).
  if (!updated) return { ...item }
  const mapped = collection === "agents" ? rowToAgent(updated) : rowToApp(updated)
  return { ...mapped, logo: item.logo ?? null }
}

/**
 * Writes just the display order of one row.
 *
 * Deliberately NOT `updateItem`: reordering has no business rewriting name,
 * description or the client/agent ids. A full-row PATCH would also overwrite
 * whatever another admin changed in the seconds since this browser last
 * fetched — and a reorder touches every row in the list, so it would do that
 * wholesale.
 */
export async function updateSortOrder(id, sortOrder) {
  await adminDv(`/${TABLE}(${id})`, {
    method: "PATCH",
    body: JSON.stringify({ tyro_sortorder: sortOrder }),
  })
}

/**
 * Switches one catalog row on or off.
 *
 * Same reasoning as updateSortOrder: a full-row PATCH would rewrite fields the
 * toggle has no opinion about. This is NOT a delete — the row, its ids and its
 * logo stay exactly as they are, which is the whole point of having a switch
 * next to the delete button.
 */
export async function updateActive(id, isActive) {
  await adminDv(`/${TABLE}(${id})`, {
    method: "PATCH",
    body: JSON.stringify({ tyro_isactive: Boolean(isActive) }),
  })
}

export async function deleteItem(id) {
  await adminDv(`/${TABLE}(${id})`, { method: "DELETE" })
}
