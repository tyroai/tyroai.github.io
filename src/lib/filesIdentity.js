import { kqlPhrase, pathKql } from "@/lib/filesQuery"
import { onSessionClear } from "@/lib/sessionCache"


const READY = "ready"
export const MINE_RUNGS = ["upn", "mail", "onedrive"]

const state = new Map()
const probes = new Map()
const listeners = new Set()
let epoch = 0

function entry(accountKey) {
  let e = state.get(accountKey)
  if (!e) {
    e = { rung: null, failed: new Set(), values: {}, mail: undefined }
    state.set(accountKey, e)
  }
  return e
}

function emit() {
  for (const fn of [...listeners]) fn()
}

export function subscribeMineRung(fn) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

export function mineRungFor(account) {
  const k = account?.homeAccountId
  return k ? (state.get(k)?.rung ?? null) : null
}

export function mineAddressesFor(account) {
  const e = account?.homeAccountId ? state.get(account.homeAccountId) : null
  return {
    rung: e?.rung ?? null,
    address: e?.rung ? (e.values[e.rung] ?? "") : "",
    mail: e?.mail || "",
  }
}

export function resetRecentFilesRung() {
  epoch += 1
  state.clear()
  probes.clear()
  emit()
}
onSessionClear(resetRecentFilesRung)

export function mineRungStateSize() {
  return state.size + probes.size
}

export function othersAvailable(rung) {
  return rung !== "onedrive"
}

export function mineKql(rung) {
  const value = String(rung?.value ?? "").trim()
  if (!value) return ""
  if (rung.id === "onedrive") return pathKql(value)
  const who = kqlPhrase(value)
  return `(EditorOWSUSER:${who} OR AuthorOWSUSER:${who})`
}

export function othersKql(rung) {
  const value = String(rung?.value ?? "").trim()
  if (!value || rung.id === "onedrive") return ""
  return `-EditorOWSUSER:${kqlPhrase(value)}`
}

export function personClauseFor(person, rung) {
  if (!person || !rung) return { clause: "", applied: false, unavailable: false }
  const clause = person === "me" ? mineKql(rung) : person === "others" ? othersKql(rung) : ""
  return {
    clause,
    applied: Boolean(clause),
    unavailable: person === "others" && rung.id === "onedrive",
  }
}

function sameAddress(a, b) {
  return (
    String(a ?? "")
      .trim()
      .toLowerCase() ===
    String(b ?? "")
      .trim()
      .toLowerCase()
  )
}

export function knownRung(accountKey, ids = {}) {
  const e = state.get(accountKey)
  if (!e?.rung) return null
  const value =
    e.rung === "onedrive"
      ? String(ids.myRoot || e.values.onedrive || "")
      : String(e.values[e.rung] || "")
  return { id: e.rung, value }
}

export function rootPending(ids = {}) {
  const s = ids.myRootStatus
  if (!s || s === "loading" || s === "idle")
    return { status: "loading", items: [], waiting: "myDrive", mineRung: null }
  if (s === READY)
    return { status: "error", items: [], code: "noDriveUrl", call: "drive", mineRung: null }
  return {
    status: s,
    items: [],
    httpStatus: ids.myRootHttp,
    code: ids.myRootCode,
    detail: ids.myRootDetail,
    call: "drive",
    mineRung: null,
  }
}

const ABORTED = Object.freeze({ status: "unauthenticated", items: [], mineRung: null })

export async function walkRungs({ accountKey, ids = {}, attempt, fetchMail = async () => "" }) {
  const startedAt = epoch
  const e = entry(accountKey)
  const known = knownRung(accountKey, ids)
  if (known) {
    if (!known.value) return rootPending(ids)
    return { ...(await attempt(known)), mineRung: known.id }
  }
  for (const id of MINE_RUNGS) {
    if (e.failed.has(id)) continue
    let value
    if (id === "upn") value = String(ids.upn ?? "").trim()
    else if (id === "mail") {
      if (e.mail === undefined) {
        const m = typeof ids.mail === "string" ? ids.mail : await fetchMail()
        if (startedAt !== epoch) return ABORTED
        e.mail = String(m ?? "").trim()
      }
      value = e.mail && !sameAddress(e.mail, ids.upn) ? e.mail : ""
    } else value = String(ids.myRoot ?? "").trim()
    if (!value) {
      if (id === "onedrive") return rootPending(ids)
      e.failed.add(id)
      continue
    }
    const res = await attempt({ id, value })
    if (startedAt !== epoch) return ABORTED
    const ready = res.status === READY
    const hits = ready ? (res.items?.length ?? 0) : 0
    if (ready && (hits > 0 || id === "onedrive")) {
      if (!e.rung) {
        e.rung = id
        e.values[id] = value
        emit()
      }
      return { ...res, mineRung: id }
    }
    if ((ready && hits === 0) || res.rejected) {
      e.failed.add(id)
      continue
    }
    return { ...res, mineRung: null }
  }
  return rootPending(ids)
}

export function ensureMineRung({ accountKey, ids = {}, attempt, fetchMail }) {
  const known = knownRung(accountKey, ids)
  if (known) return Promise.resolve({ rung: known, result: null })
  const pending = probes.get(accountKey)
  if (pending) return pending
  const run = walkRungs({ accountKey, ids, attempt, fetchMail }).then((result) => ({
    rung: knownRung(accountKey, ids),
    result,
  }))
  probes.set(accountKey, run)
  run
    .finally(() => {
      if (probes.get(accountKey) === run) probes.delete(accountKey)
    })
    .catch(() => {})
  return run
}
