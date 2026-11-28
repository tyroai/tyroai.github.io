import { sameAgentName } from "@/lib/agentName"

/**
 * Which catalog entries this app surfaces — a LOCAL preference, never a write
 * to Dataverse.
 *
 * The `tyro_launcherapp` table is owned by tyroAI (its launcher): agents and
 * business apps are created, edited and deleted there. tyroTrade is a consumer
 * of that catalog. "Remove" here means "stop showing it in tyroTrade", and it
 * must leave the row untouched — deleting from this app would take the entry
 * away from the launcher and every other app reading the same table.
 *
 * Stored as a list of HIDDEN ids rather than visible ones, so anything newly
 * added in tyro shows up here by default instead of silently staying invisible
 * until someone notices and opts it in.
 *
 * Scope: this browser. There is no shared "what tyroTrade shows" record to
 * write to without touching Dataverse, which is exactly what this must not do.
 */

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
    // Storage full or blocked — the in-memory state still applies for this
    // session; the preference just won't survive a reload.
  }
}

/** Drops hidden entries from a catalog list. */
export function applyVisibility(items, hiddenIds) {
  if (!hiddenIds?.length) return items
  const hidden = new Set(hiddenIds.map(String))
  return items.filter((item) => !hidden.has(String(item.id)))
}

// ---------------------------------------------------------------------------
// Display order
//
// Same reasoning as the hidden list: the catalog's own order belongs to tyro,
// so tyroTrade keeps its preferred order locally. Stored in a separate key
// from the hidden list because the two are independent — reordering shouldn't
// rewrite visibility, and a corrupt one shouldn't take the other down.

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
    // see writeHidden
  }
}

/**
 * Sorts a catalog list by the stored order.
 *
 * Ids the stored order doesn't mention — anything added in tyro since the last
 * reorder — keep their catalog order and go to the END rather than the front,
 * so a new entry announces itself at the bottom of the list instead of
 * displacing an arrangement someone deliberately set.
 */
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

// ---------------------------------------------------------------------------
// Entries that start switched OFF
//
// The hidden list stores IDS, but a catalog row's GUID differs between the dev
// and prod Dataverse environments — the same reason `surfaceAgent.js` matches
// on name. So the defaults are names, resolved against whatever catalog this
// browser actually loaded.
//
// Seeded ONCE, behind its own version key. It cannot be a plain default inside
// readHidden(), because "hidden" and "never chosen" would then be
// indistinguishable: switching one of these back on in Settings would be
// undone on the next reload. Writing the ids in once means the preference is
// afterwards owned by the user like any other.
//
// Bump SEED_VERSION to apply a new default set to browsers that already ran an
// older one. That re-hides an entry someone had switched on, so only bump it
// when that is the intent.

const SEED_KEY = "tyrotrade-hidden-seed-v"
// v3: v2 could stamp itself while the catalog was still the seedConfig
// placeholder (ids that exist nowhere in Dataverse), so browsers that booted
// on a cold cache ended up with everything visible and the marker burned.
// The bump re-applies the default once now that seeding waits for the real
// catalog.
const SEED_VERSION = "3"

/** Normalised names of the agents that ship switched ON — everything else in
 *  the catalog starts hidden and is opted into from Settings. v1 of this seed
 *  was a blacklist (hide HR + Sales365); a trade-operations app turned out to
 *  want the opposite default, so v2 keeps only the trading agent and the
 *  office assistant. Compared through `sameAgentName` — the catalog writes
 *  these names by hand and they drift: spacing, and since 2026-10-07 the
 *  brand prefix too ("TYRO Trader" → "Trader"). An exact match here would
 *  hide EVERY agent in a fresh browser. */
const DEFAULT_VISIBLE_AGENTS = ["tyro trader", "tyro office"]

/**
 * Ids to seed as hidden, or null when there is nothing to do.
 *
 * Returns null until the catalog has actually loaded: seeding against an empty
 * list would burn the version key without hiding anything, and the defaults
 * would never apply.
 */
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

/** Mark the seed as applied. Called even when nothing matched — a catalog
 *  without these agents is a finished answer, not a retry. */
export function markHiddenSeedApplied() {
  try {
    window.localStorage.setItem(SEED_KEY, SEED_VERSION)
  } catch {
    // storage blocked — the seed simply re-evaluates next boot
  }
}

export const VISIBILITY_STORAGE_KEY = STORAGE_KEY
export const HIDDEN_SEED_KEY = SEED_KEY
export const ORDER_STORAGE_KEY = ORDER_KEY
