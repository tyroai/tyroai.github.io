
export const MAX_ZOOM = 5
export const ZOOM_STEP = 1.5
export const TAP_ZOOM = 2.5

export function normalizeAngle(deg) {
  const n = Number(deg)
  if (!Number.isFinite(n)) return 0
  const quarter = Math.round(n / 90) * 90
  return ((quarter % 360) + 360) % 360
}

export const isSideways = (deg) => normalizeAngle(deg) % 180 === 90

export function rotatedSize(width, height, deg) {
  return isSideways(deg) ? { width: height, height: width } : { width, height }
}

export function shortestTurn(from, to) {
  const d = normalizeAngle(normalizeAngle(to) - normalizeAngle(from))
  return d === 270 ? -90 : d
}

export function fitRotated(natural, deg, frame) {
  const fit = (w, h) => Math.min(1, frame.width / w, frame.height / h)
  const r = rotatedSize(natural.width, natural.height, deg)
  const f0 = fit(natural.width, natural.height)
  const f = fit(r.width, r.height)
  return {
    box: { width: r.width * f, height: r.height * f },
    img: { width: natural.width * f0, height: natural.height * f0 },
    k: f0 > 0 ? f / f0 : 1,
  }
}

export function clampZoom(scale) {
  const s = Number(scale)
  if (!Number.isFinite(s)) return 1
  return Math.min(MAX_ZOOM, Math.max(1, s))
}

export function clampPan(pan, scale, size, view) {
  if (scale <= 1) return 0
  const limit = Math.abs(scale * size - view) / 2
  return Math.min(limit, Math.max(-limit, pan))
}

export function anchorPan(d, pan, from, to) {
  return d - (to / from) * (d - pan)
}
