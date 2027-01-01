import { onSessionClear } from "@/lib/sessionCache"
const state = { lastQuery: "", stash: null, metas: new Map(), trails: new Map() }

export const FILES_PARAMS = ["fsrc", "floc", "ft", "fd", "fp", "fs", "forg"]

const NAV_CAP = 500

function capped(map, key, value) {
  map.delete(key)
  map.set(key, value)
  while (map.size > NAV_CAP) map.delete(map.keys().next().value)
}

export function clearFilesNav() {
  state.lastQuery = ""
  state.stash = null
  state.metas.clear()
  state.trails.clear()
}
onSessionClear(clearFilesNav)

export function filesNavSize() {
  return state.metas.size + state.trails.size + (state.lastQuery ? 1 : 0) + (state.stash ? 1 : 0)
}

export function lastQuery() {
  return state.lastQuery
}
export function rememberQuery(q) {
  state.lastQuery = q
}

export function stashFilesParams(params) {
  const next = new URLSearchParams(params)
  const kept = {}
  for (const k of FILES_PARAMS) {
    if (next.has(k)) kept[k] = next.get(k)
    next.delete(k)
  }
  state.stash = Object.keys(kept).length ? kept : null
  return next
}

export function restoreFilesParams(params) {
  const next = new URLSearchParams(params)
  if (!state.stash || FILES_PARAMS.some((k) => next.has(k))) return next
  for (const [k, v] of Object.entries(state.stash)) next.set(k, v)
  return next
}

export function rememberMeta(token, meta) {
  if (!token || !meta?.name) return
  capped(state.metas, token, { ...state.metas.get(token), ...meta })
}
export function metaFor(token) {
  return token ? (state.metas.get(token) ?? null) : null
}

export function rememberStep(from, to) {
  if (!to?.token || !from?.token || from.token === to.token) return
  const parent = state.trails.get(from.token) ?? []
  const cut = parent.findIndex((c) => c.token === to.token)
  capped(
    state.trails,
    to.token,
    cut >= 0 ? parent.slice(0, cut) : [...parent, { token: from.token, name: from.name }],
  )
}
export function trailFor(token) {
  return token ? (state.trails.get(token) ?? []) : []
}
