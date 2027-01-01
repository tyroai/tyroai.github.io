
export function cotReadKey(net, change) {
  if (typeof net !== "number" || !Number.isFinite(net)) return null
  const side = net < 0 ? "sell" : "buy"
  if (typeof change !== "number" || !Number.isFinite(change) || change === 0) return side
  const grows = side === "buy" ? change > 0 : change < 0
  return `${side}${grows ? "Up" : "Down"}`
}

export function calendarReadKey(inside, total) {
  if (!total || !Number.isFinite(inside) || !Number.isFinite(total)) return null
  if (inside <= 0) return "none"
  return inside / total >= 0.5 ? "most" : "some"
}

export function readDir(delta, threshold) {
  if (typeof delta !== "number" || !Number.isFinite(delta)) return undefined
  return Math.abs(delta) < threshold ? "flat" : delta > 0 ? "up" : "down"
}
