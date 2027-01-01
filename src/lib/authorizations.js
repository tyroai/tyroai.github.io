import { syncTradeAccess } from "./tradeAccessSync"
import { adminDv, tyroCall } from "./tyroService"


const AUTH_SET = "tyro_authorizedapps"
const REQ_SET = "tyro_requestapps"

export const APP_SEPARATOR = ";"

export function parseApps(value) {
  if (!value) return []
  return String(value)
    .split(APP_SEPARATOR)
    .map((s) => s.trim())
    .filter(Boolean)
}

function odataQuote(value) {
  return String(value ?? "").replace(/'/g, "''")
}

const AUTH_SELECT = ["tyro_authorizedappid", "tyro_useremail", "tyro_apps", "tyro_isadmin"].join(
  ",",
)

const REQ_BASE_COLUMNS = [
  "tyro_requestappid",
  "tyro_useremail",
  "tyro_requestedapp",
  "tyro_iscompleted",
  "createdon",
]

const REQ_NOTE_COLUMNS = ["tyro_usernote", "tyro_adminnote"]

let notesAvailable = true

export function areNotesAvailable() {
  return notesAvailable
}

function reqSelect() {
  const cols = notesAvailable ? [...REQ_BASE_COLUMNS, ...REQ_NOTE_COLUMNS] : REQ_BASE_COLUMNS
  return cols.join(",")
}

function isMissingNoteColumn(err) {
  const msg = String(err?.message ?? "")
  return REQ_NOTE_COLUMNS.some((c) => msg.includes(c))
}

async function reqQuery(build) {
  try {
    return await adminDv(build(reqSelect()))
  } catch (err) {
    if (notesAvailable && isMissingNoteColumn(err)) {
      notesAvailable = false
      return adminDv(build(reqSelect()))
    }
    throw err
  }
}

function toAuthorization(r) {
  return {
    id: r.tyro_authorizedappid,
    upn: r.tyro_useremail ?? "",
    apps: parseApps(r.tyro_apps),
    isAdmin: r.tyro_isadmin === true,
  }
}

function toRequest(r) {
  return {
    id: r.tyro_requestappid,
    upn: r.tyro_useremail ?? "",
    app: r.tyro_requestedapp ?? "",
    isCompleted: r.tyro_iscompleted === true,
    createdOn: r.createdon ?? null,
    userNote: r.tyro_usernote ?? "",
    adminNote: r.tyro_adminnote ?? "",
  }
}

export async function fetchAuthorizations() {
  const data = await adminDv(`/${AUTH_SET}?$select=${AUTH_SELECT}&$orderby=tyro_useremail asc`)
  return (data?.value ?? []).map(toAuthorization)
}

export async function fetchRequests() {
  const data = await reqQuery((sel) => `/${REQ_SET}?$select=${sel}&$orderby=createdon desc`)
  return (data?.value ?? []).map(toRequest)
}

export async function fetchAuthorizationFor(upn) {
  const key = odataQuote(upn)
  if (!key) return null
  const data = await adminDv(
    `/${AUTH_SET}?$select=${AUTH_SELECT}&$filter=tyro_useremail eq '${key}'&$top=1`,
  )
  const row = (data?.value ?? [])[0]
  return row ? toAuthorization(row) : null
}

export async function fetchMyAuthorization() {
  const out = await tyroCall("me")
  return out?.row ? toAuthorization(out.row) : null
}



export const DV_DUPLICATE_UPN = "duplicate-upn"

function asDuplicate(err) {
  const msg = String(err?.message ?? "")
  const isPrecondition = /^Dataverse 412:/.test(msg)
  const saysDuplicate = /duplicate|0x80040237|0x8004025[0-9a-f]/i.test(msg)
  if (isPrecondition || saysDuplicate) {
    const e = new Error(msg)
    e.code = DV_DUPLICATE_UPN
    e.cause = err
    return e
  }
  return err
}

export async function createAuthorization({ upn, apps = [], isAdmin = false }) {
  const key = String(upn ?? "").trim()
  if (!key) throw new Error("UPN bos olamaz")
  try {
    const row = await adminDv(`/${AUTH_SET}`, {
      method: "POST",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify({
        tyro_useremail: key,
        tyro_apps: apps.length ? apps.join(APP_SEPARATOR) : null,
        tyro_isadmin: Boolean(isAdmin),
      }),
    })
    await syncTradeAccess(null, { upn: key, apps })
    return row ? toAuthorization(row) : null
  } catch (err) {
    throw asDuplicate(err)
  }
}

export async function updateAuthorizationUpn(id, upn) {
  const key = String(upn ?? "").trim()
  if (!key) throw new Error("UPN bos olamaz")
  const before = await readForSync(id)
  try {
    await adminDv(`/${AUTH_SET}(${id})`, {
      method: "PATCH",
      body: JSON.stringify({ tyro_useremail: key }),
    })
  } catch (err) {
    throw asDuplicate(err)
  }
  if (before) await syncTradeAccess(before, { ...before, upn: key })
}

export async function deleteAuthorization(id) {
  const before = await readForSync(id)
  await adminDv(`/${AUTH_SET}(${id})`, { method: "DELETE" })
  if (before) await syncTradeAccess(before, null)
}

async function readForSync(id) {
  const r = await adminDv(`/${AUTH_SET}(${id})?$select=tyro_useremail,tyro_apps`).catch(() => null)
  return r ? { upn: r.tyro_useremail ?? "", apps: parseApps(r.tyro_apps) } : null
}

export async function updateAuthorizedApps(id, apps) {
  const value = apps.length ? apps.join(APP_SEPARATOR) : null
  const before = await readForSync(id)
  await adminDv(`/${AUTH_SET}(${id})`, {
    method: "PATCH",
    body: JSON.stringify({ tyro_apps: value }),
  })
  if (before) await syncTradeAccess(before, { ...before, apps })
}

export async function setRequestAdminNote(id, note) {
  const value = String(note ?? "").trim()
  await adminDv(`/${REQ_SET}(${id})`, {
    method: "PATCH",
    body: JSON.stringify({ tyro_adminnote: value || null }),
  })
}

export async function setRequestCompleted(id, completed) {
  await adminDv(`/${REQ_SET}(${id})`, {
    method: "PATCH",
    body: JSON.stringify({ tyro_iscompleted: Boolean(completed) }),
  })
}

export async function createRequest(upn, app, userNote) {
  if (!odataQuote(upn) || !odataQuote(app)) return { created: false, row: null }
  const out = await tyroCall("request", { app, note: String(userNote ?? "").trim() })
  return { created: out.created === true, row: out.row ? toRequest(out.row) : null }
}

export async function setAuthorizationAdmin(id, isAdmin) {
  await adminDv(`/${AUTH_SET}(${id})`, {
    method: "PATCH",
    body: JSON.stringify({ tyro_isadmin: Boolean(isAdmin) }),
  })
}

export async function approveRequest({ upn, app, requestId }) {
  const row = await fetchAuthorizationFor(upn)
  if (row) {
    if (!row.apps.includes(app)) {
      await updateAuthorizedApps(row.id, [...row.apps, app])
    }
  } else {
    await adminDv(`/${AUTH_SET}`, {
      method: "POST",
      body: JSON.stringify({
        tyro_useremail: upn,
        tyro_apps: app,
        tyro_isadmin: false,
      }),
    })
    await syncTradeAccess(null, { upn, apps: [app] })
  }
  await setRequestCompleted(requestId, true)
}

export async function deleteRequest(id) {
  await adminDv(`/${REQ_SET}(${id})`, { method: "DELETE" })
}

export async function countOpenRequests() {
  const data = await adminDv(
    `/${REQ_SET}?$select=tyro_requestappid&$count=true&$top=1` +
      `&$filter=tyro_iscompleted eq false`,
  )
  return Number(data?.["@odata.count"] ?? 0)
}

export async function fetchMyOpenRequests(upn) {
  if (!odataQuote(upn)) return []
  const data = await tyroCall("my-requests")
  return (data?.value ?? []).map(toRequest).filter((r) => r.app)
}
