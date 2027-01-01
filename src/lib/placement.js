const GAP = 12
const SIDES = ["right", "left", "bottom", "top"]

export function roomiestSide(rect, size, preferred = "bottom", view) {
  const vw = view?.width ?? window.innerWidth
  const vh = view?.height ?? window.innerHeight
  const room = {
    top: rect.top - GAP,
    bottom: vh - rect.bottom - GAP,
    left: rect.left - GAP,
    right: vw - rect.right - GAP,
  }
  const clamp = (n) => Math.max(0, Math.min(1, n))
  const across = (side) => (room[side] >= size.width ? 1 : clamp(room[side] / size.width) / 2)
  const shown = (side) =>
    side === "left" || side === "right"
      ? across(side) * clamp((vh - 2 * GAP) / size.height)
      : clamp(room[side] / size.height) * clamp((vw - 2 * GAP) / size.width)
  const wants = Array.isArray(preferred) ? preferred : [preferred]
  const fits = wants.find((s) => shown(s) >= 0.999)
  if (fits) return fits
  return SIDES.reduce((best, s) => {
    const d = shown(s) - shown(best)
    return d > 0.001 || (Math.abs(d) <= 0.001 && room[s] > room[best]) ? s : best
  }, wants[0])
}

export const alignFor = (side, align = "start") =>
  side === "left" || side === "right" ? "center" : align
