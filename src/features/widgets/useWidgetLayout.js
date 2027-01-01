import { useCallback, useState } from "react"
import {
  BOARDS,
  BOARD_RETIRED,
  CATALOG,
  DEFAULT_LAYOUT,
  MERGED,
  RENAMED,
  TWINS,
  looksOf,
  onBoard,
  validLook,
} from "./layout"
import { baseLook } from "./paletteTokens"
import {
  addAll,
  addTo,
  appendTo,
  catalogIds,
  grouped,
  members,
  splitOpen,
  moveTo,
  removeMember,
  showAt,
  stackOnto,
  step,
  swapMember,
  unstack,
} from "./layoutOps"

const has = (list, id) => list.some((x) => x.id === id)
function insertNear(list, item, anchor, after) {
  const at = list.findIndex((x) => x.id === anchor)
  list.splice(at < 0 ? list.length : at + (after ? 1 : 0), 0, item)
}
const wide = (list) => list.map((x) => `${x.id}${x.wide ? "+" : ""}`).join(" ")

const V6_DEFAULT =
  "weather brief+ next-meeting ask+ rhythm+ nudge week+ focus pending-mail+ planner " +
  "recent-files team-today+ suggest holiday market+ travel focus-window outcomes+ feed-picks+"
const V5_DEFAULT =
  "brief+ next-meeting rhythm+ nudge pending-mail planner recent-files suggest team-today+ " +
  "holiday travel market+ week focus outcomes+ focus-window feed-picks"

export function migrateLayout(items, v) {
  let next = items.filter(Boolean)
  if (v < 2) {
    next = next.map((x) => (x.id === "nudge" ? { ...x, wide: false } : x))
    if (!has(next, "rhythm")) insertNear(next, { id: "rhythm", wide: true }, "week", false)
  }
  if (v < 3) {
    next = next.map((x) => (x.id === "week" ? { ...x, wide: false } : x))
    if (!has(next, "travel")) insertNear(next, { id: "travel", wide: false }, "holiday", true)
  }
  if (v < 4) {
    const swap = { rhythm: { id: "market", wide: true }, nudge: { id: "focus", wide: false } }
    next = next.map((x) => (swap[x.id] && !has(next, swap[x.id].id) ? swap[x.id] : x))
    for (const item of Object.values(swap)) if (!has(next, item.id)) next.push(item)
  }
  if (v < 5) {
    const hero = [
      { id: "brief", wide: true },
      { id: "next-meeting", wide: false },
      { id: "rhythm", wide: true },
      { id: "nudge", wide: false },
    ].filter((x) => !has(next, x.id))
    next = [...hero, ...next]
  }
  if (v < 6) {
    if (wide(next) === V5_DEFAULT) return DEFAULT_LAYOUT.map((x) => ({ ...x }))
    if (!has(next, "weather")) next.unshift({ id: "weather", wide: false })
    if (!has(next, "ask")) next.splice(Math.min(3, next.length), 0, { id: "ask", wide: true })
  }
  if (v < 7) {
    if (wide(next) === V6_DEFAULT) return DEFAULT_LAYOUT.map((x) => ({ ...x }))
    const left = new Set(["weather", "ask"])
    const main = new Set(["brief", "next-meeting", "rhythm", "nudge"])
    next = grouped(
      next.map((x) => ({
        ...x,
        zone: left.has(x.id) ? "left" : main.has(x.id) ? "main" : "more",
      })),
    )
  }
  return next
}

const HOME_DROPPED = new Set(["day-summary", "focus"])
const WEATHER_CARDS = new Set(["weather", "weather-plain"])

export function migrateHomeLayout(items, v) {
  let next = items.filter(Boolean)
  if (v < 2) {
    next = next
      .map((x) => {
        const ids = (Array.isArray(x.stack) ? x.stack : [x.id]).filter(
          (id) => !HOME_DROPPED.has(id),
        )
        if (!ids.length) return null
        return ids.length > 1
          ? { ...x, id: ids[0], stack: ids, at: 0 }
          : { ...x, id: ids[0], stack: undefined }
      })
      .filter(Boolean)
    const hero = new Set(["brief", "next-meeting"])
    const rest = next.filter((x) => !hero.has(x.id))
    next = [
      ...rest.filter((x) => x.zone === "left"),
      { id: "brief", zone: "main", wide: true },
      { id: "next-meeting", zone: "main", wide: false },
      ...rest.filter((x) => x.zone !== "left"),
    ]
  }
  if (v < 3 && !next.some((x) => x.id === "tyro-master" || x.id === "tyro-welcome")) {
    let placed = false
    next = next
      .map((x) => {
        if (placed || !WEATHER_CARDS.has(x.id) || x.stack) return x
        placed = true
        return { ...x, id: "tyro-master", wide: false }
      })
      .filter(Boolean)
  }
  if (v < 4 && !next.some((x) => x.id === "tyro-welcome")) {
    next = next.map((x) => (x.id === "tyro-master" ? { ...x, id: "tyro-welcome" } : x))
  }
  return next
}

const MIGRATIONS = { pano: migrateLayout, home: migrateHomeLayout }

export function sanitizeLayout(list, board = BOARDS.pano) {
  const seen = new Set()
  const out = []
  const present = new Set(
    list.flatMap((x) => (x ? (Array.isArray(x.stack) ? x.stack : [x.id]) : [])),
  )
  const resolve = (raw) => {
    const id = RENAMED[raw] ?? raw
    const to = MERGED[id] ?? BOARD_RETIRED[id]
    return to ? (present.has(to) ? null : to) : id
  }
  for (const x of list) {
    if (!x) continue
    const ids = (Array.isArray(x.stack) ? x.stack : [x.id])
      .map(resolve)
      .filter((id) => id && onBoard(id) && !seen.has(id) && seen.add(id))
    if (!ids.length) continue
    const zone = board.zones.includes(x.zone) ? x.zone : board.addZone
    const base = { id: ids[0], zone, wide: Boolean(x.wide) }
    if (x.wide && x.tall) base.tall = true
    out.push(
      ids.length > 1
        ? { ...base, stack: ids, at: Math.min(Math.max(0, Number(x.at) || 0), ids.length - 1) }
        : base,
    )
  }
  return grouped(out)
}

export function sanitizeLooks(raw, defaults = {}) {
  const out = {}
  if (!raw || typeof raw !== "object") return out
  for (const [rawId, look] of Object.entries(raw)) {
    const merged = MERGED[rawId] ?? BOARD_RETIRED[RENAMED[rawId] ?? rawId]
    const id = merged ?? RENAMED[rawId] ?? rawId
    const options = looksOf(id)
    if (!CATALOG[id] || !validLook(id, look) || look === (defaults[id] ?? options[0])) continue
    if (merged ? !(merged in raw) && !(id in out) : RENAMED[rawId] || !(id in out)) out[id] = look
  }
  return out
}

function load(board) {
  const fresh = { items: board.defaults, looks: {}, ambient: false }
  try {
    const raw = JSON.parse(localStorage.getItem(board.key) ?? "null")
    const v = Number(raw?.v)
    if (!Array.isArray(raw?.items) || !(v >= 1 && v <= board.version)) return fresh
    const migrate = MIGRATIONS[board.id]
    const items = migrate && v < board.version ? migrate(raw.items, v) : raw.items
    const looks = sanitizeLooks(raw.looks, board.defaultLooks)
    const ambient =
      typeof raw.ambient === "boolean"
        ? raw.ambient
        : Object.values(looks).some((look) => baseLook(look) === "glass")
    const placed = sanitizeLayout(items, board)
    return { items: placed, looks, ambient }
  } catch {
    return fresh
  }
}

export function useWidgetLayout(available, board = BOARDS.pano) {
  const [state, setState] = useState(() => load(board))
  const { items, looks, ambient } = state
  const save = useCallback(
    (next) => {
      setState(next)
      try {
        localStorage.setItem(board.key, JSON.stringify({ v: board.version, ...next }))
      } catch {
      }
    },
    [board],
  )
  const commit = (nextItems, nextLooks = looks) =>
    save({ items: nextItems, looks: nextLooks, ambient })

  const { open: visible, closed } = splitOpen(items, (id) => available.has(id))
  const placed = new Set(items.flatMap(members))
  const hidden = catalogIds(Object.keys(CATALOG).filter(onBoard), available, placed, TWINS)
  const apply = (fn) => commit(grouped([...fn(visible), ...closed]))
  const lookOf = (id) => looks[id] ?? board.defaultLooks?.[id] ?? looksOf(id)[0]
  return {
    items: visible,
    hidden,
    looks,
    lookOf,
    hasGlass: Object.entries(looks).some(
      ([id, look]) => baseLook(look) === "glass" && placed.has(id),
    ),
    ambient,
    setAmbient: (on) => save({ items, looks, ambient: Boolean(on) }),
    zones: board.zones,
    addZone: board.addZone,
    labels: board.labels,
    tour: board.tour,
    isDefault:
      !ambient &&
      !Object.keys(looks).length &&
      JSON.stringify(items) === JSON.stringify(board.defaults),
    moveTo: (id, targetId) => apply((list) => moveTo(list, id, targetId)),
    appendTo: (id, zone) => apply((list) => appendTo(list, id, zone)),
    step: (id, dir) => apply((list) => step(list, id, dir, board.zones)),
    stackOnto: (id, targetId) => apply((list) => stackOnto(list, id, targetId)),
    unstack: (slotId, memberId) => apply((list) => unstack(list, slotId, memberId)),
    show: (slotId, at) => apply((list) => showAt(list, slotId, at)),
    setLook(id, look) {
      const next = { ...looks }
      if (look === (board.defaultLooks?.[id] ?? looksOf(id)[0])) delete next[id]
      else next[id] = look
      commit(items, next)
    },
    remove(slotId, memberId) {
      const gone = memberId ?? slotId
      const rest = { ...looks }
      delete rest[gone]
      commit(grouped([...removeMember(visible, slotId, gone), ...closed]), rest)
      return state
    },
    restore(prev) {
      save(prev)
    },
    add(id, zone = board.addZone) {
      commit(addTo(items, id, zone, CATALOG[id]))
    },
    addMany(ids, zone = board.addZone) {
      commit(addAll(items, ids, zone, CATALOG))
      return state
    },
    resize(slotId) {
      commit(items.map((x) => (x.id === slotId ? { ...x, wide: !x.wide, tall: undefined } : x)))
    },
    sizes: Boolean(board.sizes),
    setSize(slotId, size) {
      commit(
        items.map((x) => {
          if (x.id !== slotId) return x
          const next = { ...x, wide: size !== "s" }
          if (size === "l") next.tall = true
          else delete next.tall
          return next
        }),
      )
    },
    swap(slotId, from, to) {
      save({ items: swapMember(items, slotId, from, to), looks, ambient })
      return slotId === from ? to : slotId
    },
    reset() {
      try {
        localStorage.removeItem(board.key)
      } catch {
      }
      setState({ items: board.defaults, looks: {}, ambient: false })
      return state
    },
  }
}
