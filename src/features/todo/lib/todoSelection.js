
export function rangeIds(order, from, to) {
  const a = order.indexOf(from)
  const b = order.indexOf(to)
  if (a < 0 || b < 0) return [to]
  return a <= b ? order.slice(a, b + 1) : order.slice(b, a + 1)
}

export function nextSelection(selected, order, id, { range = false, anchor = null } = {}) {
  const next = new Set(selected)
  if (range && anchor && anchor !== id) {
    for (const x of rangeIds(order, anchor, id)) next.add(x)
    return next
  }
  if (next.has(id)) next.delete(id)
  else next.add(id)
  return next
}

export function allSelected(selected, order) {
  return order.length > 0 && order.every((id) => selected.has(id))
}
