export const TOGGLES = ["toggle:focus", "toggle:present", "toggle:notch"] as const
export const TOOLS = [
  "tool:task",
  "tool:voice",
  "tool:presence",
  "tool:oof",
  "tool:shortcuts",
] as const
export const BUILTINS: readonly string[] = [...TOGGLES, ...TOOLS]
export type ToggleId = (typeof TOGGLES)[number]

export const PINNED_LAST = "tool:shortcuts"

export const DEFAULT_TILES: readonly string[] = [
  "toggle:focus",
  "radio",
  "toggle:present",
  "tool:presence",
  "tool:oof",
  "focus-timer",
  "weather",
  "market",
  "tool:voice",
  "sticky",
  "tyro-fx",
  "tyro-translate",
  "world-clock",
  "tibot-rings",
  PINNED_LAST,
]

export const DEFAULT_STANDIN: Readonly<Record<string, string>> = { "tibot-rings": "holiday" }

export const CONTROL_MAX = 16

type Pred = (id: string) => boolean

export const isBuiltin = (id: string): boolean => BUILTINS.includes(id)
export const isToggle = (id: string): id is ToggleId => (TOGGLES as readonly string[]).includes(id)

export type TileSize = "large" | "full" | "wide" | "small"
const SMALL = new Set(["sticky", "tool:voice"])
export const tileSize = (id: string): TileSize =>
  id === "radio" ? "large" : id === "tool:shortcuts" ? "full" : SMALL.has(id) ? "small" : "wide"

export function sizeOptions(id: string): TileSize[] {
  if (id === PINNED_LAST) return ["full"]
  if (id === "radio") return ["wide", "large"]
  return ["small", "wide"]
}

export const sizeOf = (id: string, sizes: Record<string, string> | null | undefined): TileSize => {
  const want = sizes?.[id] as TileSize | undefined
  return want && sizeOptions(id).includes(want) ? want : tileSize(id)
}

export function sanitizeSizes(
  raw: unknown,
  known: (id: string) => boolean,
): Record<string, TileSize> {
  const out: Record<string, TileSize> = {}
  if (!raw || typeof raw !== "object") return out
  for (const [id, size] of Object.entries(raw as Record<string, unknown>)) {
    if (!known(id) || typeof size !== "string") continue
    const s = size as TileSize
    if (sizeOptions(id).includes(s) && s !== tileSize(id)) out[id] = s
  }
  return out
}

export function moveTile(list: readonly string[], id: string, to: number): readonly string[] {
  const from = list.indexOf(id)
  if (from < 0 || id === PINNED_LAST) return list
  const last = list.length - (list.includes(PINNED_LAST) ? 2 : 1)
  const at = Math.max(0, Math.min(last, to))
  if (at === from) return list
  const next = list.filter((x) => x !== id)
  next.splice(at, 0, id)
  return next
}

export function sanitizeTiles(
  raw: unknown,
  eligible: Pred,
  alias: (id: string) => string = (x) => x,
) {
  if (!Array.isArray(raw)) return null
  const out: string[] = []
  for (const x of raw) {
    if (out.length === CONTROL_MAX) break
    const id = typeof x === "string" ? alias(x) : null
    if (id && !out.includes(id) && (isBuiltin(id) || eligible(id))) out.push(id)
  }
  return out
}

const pinLast = (list: readonly string[]): string[] =>
  list.includes(PINNED_LAST) ? [...list.filter((x) => x !== PINNED_LAST), PINNED_LAST] : [...list]

const ADDED_IN: [number, string[]][] = [
  [2, [PINNED_LAST]],
  [3, ["tool:presence", "tool:oof"]],
  [4, ["tyro-fx", "tyro-translate"]],
]

export function upgradeTiles(raw: unknown, version: number): unknown {
  if (!Array.isArray(raw)) return raw
  let list = [...raw]
  for (const [v, ids] of ADDED_IN) {
    if (version >= v) continue
    const room = CONTROL_MAX - list.length
    const missing = ids.filter((id) => !list.includes(id)).slice(0, Math.max(0, room))
    if (!missing.length) continue
    const at = list.indexOf(PINNED_LAST)
    list = at < 0 ? [...list, ...missing] : [...list.slice(0, at), ...missing, ...list.slice(at)]
  }
  return list
}

export function visibleTiles(saved: readonly string[] | null, available: Pred): string[] {
  const open = (id: string) => isBuiltin(id) || available(id)
  if (saved) return pinLast(saved.filter(open))
  const list: string[] = []
  for (const id of DEFAULT_TILES) {
    const shown = open(id) ? id : DEFAULT_STANDIN[id]
    if (shown && open(shown) && !list.includes(shown)) list.push(shown)
  }
  return pinLast(list)
}

export function addableTiles(
  current: readonly string[],
  candidates: readonly string[],
  available: Pred,
) {
  if (current.length >= CONTROL_MAX) return []
  const seen = new Set(current)
  return [...BUILTINS, ...candidates].filter((id) => {
    if (seen.has(id)) return false
    seen.add(id)
    return isBuiltin(id) || available(id)
  })
}

export const withTile = (list: readonly string[], id: string): string[] =>
  list.includes(id) || list.length >= CONTROL_MAX ? [...list] : pinLast([...list, id])

export const withoutTile = (list: readonly string[], id: string): string[] =>
  list.filter((x) => x !== id)


export interface LinkShortcut {
  id: string
  name: string
  url: string
}
export const LINK_MAX = 4
export const LINK_NAME_MAX = 24

export function safeLinkUrl(raw: unknown): string | null {
  if (typeof raw !== "string" || raw.length > 500) return null
  try {
    const u = new URL(raw.trim())
    return u.protocol === "https:" && u.hostname.includes(".") ? u.href : null
  } catch {
    return null
  }
}

export function sanitizeLinks(raw: unknown): LinkShortcut[] {
  if (!Array.isArray(raw)) return []
  const out: LinkShortcut[] = []
  for (const x of raw) {
    if (out.length === LINK_MAX) break
    const r = x as Partial<LinkShortcut> | null
    const name = typeof r?.name === "string" ? r.name.trim().slice(0, LINK_NAME_MAX) : ""
    const url = safeLinkUrl(r?.url)
    const id = typeof r?.id === "string" && /^[a-z0-9]{1,20}$/i.test(r.id) ? r.id : null
    if (name && url && id && !out.some((o) => o.id === id || o.url === url))
      out.push({ id, name, url })
  }
  return out
}
