import { useSyncExternalStore } from "react"
import { headerEligible, widgetAlias } from "../headerWidgets/headerStore"
import {
  isBuiltin,
  sanitizeLinks,
  sanitizeSizes,
  sanitizeTiles,
  tileSize,
  upgradeTiles,
} from "./controlModel"

const KEY = "tyro-control-v1"
const VERSION = 4
const EMPTY = { tiles: null, links: [], sizes: {}, look: null }
const LOOKS = new Set(["glass"])
const known = (id) => isBuiltin(id) || headerEligible(id)
const OLD_VOICE = new Set(["toggle:theme", "toggle:kadran", "toggle:live"])
const tileAlias = (id) => (OLD_VOICE.has(id) ? "tool:voice" : widgetAlias(id))

function read() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "null")
    if (!(raw?.v >= 1 && raw.v <= VERSION)) return EMPTY
    return {
      tiles: sanitizeTiles(upgradeTiles(raw.tiles, raw.v), headerEligible, tileAlias),
      links: sanitizeLinks(raw.links),
      sizes: sanitizeSizes(raw.sizes, known),
      look: LOOKS.has(raw.look) ? raw.look : null,
    }
  } catch {
    return EMPTY
  }
}

let state = typeof window === "undefined" ? EMPTY : read()
const subs = new Set()

function set(next) {
  state = next
  try {
    const empty =
      next.tiles == null && !next.links.length && !Object.keys(next.sizes).length && !next.look
    if (empty) localStorage.removeItem(KEY)
    else localStorage.setItem(KEY, JSON.stringify({ v: VERSION, ...next }))
  } catch {
  }
  for (const fn of subs) fn()
}

function subscribe(fn) {
  subs.add(fn)
  const onStorage = (e) => {
    if (e.key !== KEY) return
    state = read()
    fn()
  }
  window.addEventListener("storage", onStorage)
  return () => {
    subs.delete(fn)
    window.removeEventListener("storage", onStorage)
  }
}

const snapshot = () => state
const serverSnapshot = () => EMPTY

export const useControlTiles = () => useSyncExternalStore(subscribe, snapshot, serverSnapshot).tiles

export const useControlSizes = () => useSyncExternalStore(subscribe, snapshot, serverSnapshot).sizes

export function setTileSize(id, size) {
  const sizes = { ...state.sizes }
  if (size === tileSize(id)) delete sizes[id]
  else sizes[id] = size
  set({ ...state, sizes: sanitizeSizes(sizes, known) })
}

export const useControlLook = () => useSyncExternalStore(subscribe, snapshot, serverSnapshot).look

export const setControlLook = (look) => set({ ...state, look: LOOKS.has(look) ? look : null })

export const useControlLinks = () => useSyncExternalStore(subscribe, snapshot, serverSnapshot).links

export const setControlTiles = (tiles) => set({ ...state, tiles: [...tiles] })

export const resetControlTiles = () => set({ ...state, tiles: null, sizes: {} })

export const setControlLinks = (links) => set({ ...state, links: sanitizeLinks(links) })
