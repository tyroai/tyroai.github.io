import { ZONES } from "./layout"

const rank = (zone) => ZONES.indexOf(zone)

export const grouped = (items) => [...items].sort((a, b) => rank(a.zone) - rank(b.zone))

export function moveIds(ids, from, to) {
  const next = [...ids]
  const [moved] = next.splice(from, 1)
  next.splice(to, 0, moved)
  return next
}

export function moveTo(items, id, targetId) {
  const from = items.findIndex((x) => x.id === id)
  const to = items.findIndex((x) => x.id === targetId)
  if (from < 0 || to < 0 || from === to) return items
  const zone = items[to].zone
  if (items[from].zone === zone) return moveIds(items, from, to)
  const rest = items.filter((x) => x.id !== id)
  const at = rest.findIndex((x) => x.id === targetId)
  rest.splice(at, 0, { ...items[from], zone })
  return grouped(rest)
}

export function appendTo(items, id, zone) {
  const item = items.find((x) => x.id === id)
  if (!item) return items
  return grouped([...items.filter((x) => x.id !== id), { ...item, zone }])
}

export function step(items, id, dir, zones = ZONES) {
  const i = items.findIndex((x) => x.id === id)
  if (i < 0) return items
  const zone = items[i].zone
  const j = i + dir
  if (items[j] && items[j].zone === zone) return moveIds(items, i, j)
  const nextZone = zones[zones.indexOf(zone) + dir]
  if (!nextZone) return items
  return items.map((x) => (x.id === id ? { ...x, zone: nextZone } : x))
}

export function edges(items, id, zones = ZONES) {
  const i = items.findIndex((x) => x.id === id)
  const zone = items[i]?.zone
  const inZone = items.filter((x) => x.zone === zone)
  return {
    first: zone === zones[0] && inZone[0]?.id === id,
    last: zone === zones[zones.length - 1] && inZone[inZone.length - 1]?.id === id,
  }
}

export const members = (item) => item.stack ?? [item.id]
export const shownId = (item) => {
  const list = members(item)
  return list[Math.min(item.at ?? 0, list.length - 1)]
}
const slotOf = (list, base, at = 0) =>
  list.length > 1
    ? { ...base, id: list[0], stack: list, at: Math.min(at, list.length - 1) }
    : { id: list[0], zone: base.zone, wide: base.wide }

export function stackOnto(items, id, targetId) {
  const src = items.find((x) => x.id === id)
  const dst = items.find((x) => x.id === targetId)
  if (!src || !dst || src === dst) return items
  const merged = slotOf([...members(dst), ...members(src)], dst, dst.at ?? 0)
  return items.filter((x) => x.id !== id).map((x) => (x.id === targetId ? merged : x))
}

export function unstack(items, slotId, memberId) {
  const i = items.findIndex((x) => x.id === slotId)
  const slot = items[i]
  if (!slot || members(slot).length < 2 || !members(slot).includes(memberId)) return items
  const rest = members(slot).filter((x) => x !== memberId)
  const next = [...items]
  next.splice(i, 1, slotOf(rest, slot, slot.at ?? 0), {
    id: memberId,
    zone: slot.zone,
    wide: slot.wide,
  })
  return next
}

export function splitOpen(items, isOpen) {
  const open = []
  const closed = []
  for (const x of items) {
    const list = members(x)
    const ok = list.filter(isOpen)
    if (ok.length) {
      const shown = shownId(x)
      open.push(ok.length === list.length ? x : slotOf(ok, x, Math.max(0, ok.indexOf(shown))))
    }
    for (const id of list) {
      if (!isOpen(id)) closed.push(list.length > 1 ? { id, zone: x.zone, wide: x.wide } : x)
    }
  }
  return { open, closed }
}

export function removeMember(items, slotId, memberId) {
  const slot = items.find((x) => x.id === slotId)
  if (!slot) return items
  const rest = members(slot).filter((x) => x !== memberId)
  if (!rest.length) return items.filter((x) => x.id !== slotId)
  return items.map((x) => (x.id === slotId ? slotOf(rest, slot, slot.at ?? 0) : x))
}

export const showAt = (items, slotId, at) =>
  items.map((x) => (x.id === slotId && x.stack ? { ...x, at } : x))

export function addTo(items, id, zone, catalogEntry = {}) {
  const z = catalogEntry.zone ?? zone
  const item = { id, zone: z, wide: z !== "left" && Boolean(catalogEntry.wide) }
  return grouped(catalogEntry.zone ? [item, ...items] : [...items, item])
}

export const addAll = (items, ids, zone, catalog) =>
  ids.reduce((list, id) => addTo(list, id, zone, catalog[id]), items)

export function swapMember(items, slotId, from, to) {
  return items.map((x) => {
    if (x.id !== slotId) return x
    const id = x.id === from ? to : x.id
    return x.stack ? { ...x, id, stack: x.stack.map((m) => (m === from ? to : m)) } : { ...x, id }
  })
}

export function catalogIds(ids, available, placed, twins = {}) {
  return ids.filter(
    (id) =>
      available.has(id) &&
      !placed.has(id) &&
      !(twins[id] && (twins[id].on === false || placed.has(twins[id].to))),
  )
}
