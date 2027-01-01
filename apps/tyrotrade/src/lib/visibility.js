import { sameAgentName } from "@/lib/agentName"


const STORAGE_KEY = "tyrotrade-hidden-v1"

const EMPTY = { agents: [], businessApps: [] }

export function readHidden() {
  if (typeof window === "undefined") return EMPTY
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return EMPTY
    const parsed = JSON.parse(raw)
    return {
      agents: Array.isArray(parsed.agents) ? parsed.agents.map(String) : [],
      businessApps: Array.isArray(parsed.businessApps) ? parsed.businessApps.map(String) : [],
    }
  } catch {
    return EMPTY
  }
}

export function writeHidden(next) {
  if (typeof window === "undefined") return
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  } catch {
  }
}

export function applyVisibility(items, hiddenIds) {
  if (!hiddenIds?.length) return items
  const hidden = new Set(hiddenIds.map(String))
  return items.filter((item) => !hidden.has(String(item.id)))
}


const ORDER_KEY = "tyrotrade-order-v1"

const EMPTY_ORDER = { agents: [], businessApps: [] }

export function readOrder() {
  if (typeof window === "undefined") return EMPTY_ORDER
  try {
    const raw = window.localStorage.getItem(ORDER_KEY)
    if (!raw) return EMPTY_ORDER
    const parsed = JSON.parse(raw)
    return {
      agents: Array.isArray(parsed.agents) ? parsed.agents.map(String) : [],
      businessApps: Array.isArray(parsed.businessApps) ? parsed.businessApps.map(String) : [],
    }
  } catch {
    return EMPTY_ORDER
  }
}

export function writeOrder(next) {
  if (typeof window === "undefined") return
  try {
    window.localStorage.setItem(ORDER_KEY, JSON.stringify(next))
  } catch {
  }
}

export function applyOrder(items, orderIds) {
  if (!orderIds?.length) return items
  const rank = new Map(orderIds.map((id, i) => [String(id), i]))
  return [...items].sort((a, b) => {
    const ra = rank.get(String(a.id))
    const rb = rank.get(String(b.id))
    if (ra === undefined && rb === undefined) return 0
    if (ra === undefined) return 1
    if (rb === undefined) return -1
    return ra - rb
  })
}


const SEED_KEY = "tyrotrade-hidden-seed-v"
const SEED_VERSION = "3"

const DEFAULT_VISIBLE_AGENTS = ["tyro trader", "tyro office"]

export function pendingHiddenSeed(agents) {
  if (typeof window === "undefined") return null
  if (!agents?.length) return null
  try {
    if (window.localStorage.getItem(SEED_KEY) === SEED_VERSION) return null
  } catch {
    return null
  }
  return agents
    .filter((a) => !DEFAULT_VISIBLE_AGENTS.some((n) => sameAgentName(n, a.name)))
    .map((a) => String(a.id))
}

export function markHiddenSeedApplied() {
  try {
    window.localStorage.setItem(SEED_KEY, SEED_VERSION)
  } catch {
  }
}

export const VISIBILITY_STORAGE_KEY = STORAGE_KEY
export const HIDDEN_SEED_KEY = SEED_KEY
export const ORDER_STORAGE_KEY = ORDER_KEY
