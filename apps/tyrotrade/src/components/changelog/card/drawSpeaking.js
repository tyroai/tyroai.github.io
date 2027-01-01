
export const ZERO_PULL = { x: 0, y: 0, k: 0 }

const PULL_REACH = 13

const WELL_REACH = 30
const WELL_PULL = 21

export function drawSpeaking(ctx, ms, rgb, pull = ZERO_PULL, mode = "lean") {
  const [r, g, b] = rgb
  ctx.clearRect(0, 0, 292, 292)
  ctx.save()
  ctx.translate(146, 146)
  ctx.scale(1, -1)
  ctx.globalAlpha = 1

  const dots = []
  const phase = (ms / 1000) * 1.65
  const inclination = 0.85

  for (let lane = 0; lane < 18; lane++) {
    const offset = (lane - 8.5) * 0.065
    const edge = Math.abs(lane - 8.5) / 8.5
    for (let step = 0; step < 84; step++) {
      const angle = (step / 84) * Math.PI * 2
      const ripple =
        0.14 * Math.sin(angle * 3 - phase * 1.6 + lane * 0.19) + 0.055 * Math.sin(angle * 5 + phase)
      const perpendicular = offset + ripple
      const normalizer = 1 / Math.sqrt(1 + perpendicular * perpendicular)
      const x = Math.cos(angle) * 94 * normalizer
      const y =
        (Math.sin(angle) * Math.cos(inclination) - perpendicular * Math.sin(inclination)) *
        94 *
        normalizer
      const z =
        (Math.sin(angle) * Math.sin(inclination) + perpendicular * Math.cos(inclination)) *
        94 *
        normalizer
      const depth = (z / 94 + 1) / 2
      const perspective = 360 / (360 - z)
      dots.push({
        x: x * perspective,
        y: y * perspective,
        z,
        r: (0.65 + depth * 0.65) * (1 - edge * 0.2),
        alpha: (0.2 + depth * 0.58) * (1 - edge * 0.2),
      })
    }
  }

  for (let point = 0; point < 120; point++) {
    const y = 1 - ((point + 0.5) / 120) * 2
    const radius = Math.sqrt(1 - y * y)
    const a = point * 2.399963
    const x = Math.cos(a) * radius * 94
    const z = Math.sin(a) * radius * 94
    const p = 360 / (360 - z)
    dots.push({ x: x * p, y: y * 94 * p, z, r: 0.6, alpha: 0.07 + (0.07 * (z / 94 + 1)) / 2 })
  }

  const gx = pull.x * 146
  const gy = pull.y * 146
  const k = mode === "well" ? pull.k || 0 : 0

  dots.sort((a, c) => a.z - c.z)
  for (const dot of dots) {
    let { x, y, r: dotR, alpha } = dot
    if (k > 0) {
      const dx = gx - x
      const dy = gy - y
      const d2 = dx * dx + dy * dy
      const falloff = (WELL_REACH * WELL_REACH) / (d2 + WELL_REACH * WELL_REACH)
      const d = Math.sqrt(d2) || 1
      const shift = k * WELL_PULL * falloff
      x += (dx / d) * shift
      y += (dy / d) * shift
      dotR *= 1 + falloff * k * 0.85
      alpha = Math.min(1, alpha * (1 + falloff * k * 1.15))
    } else if (mode !== "well") {
      const lean = (dot.z / 94 + 1) / 2
      x += pull.x * PULL_REACH * lean
      y += pull.y * PULL_REACH * lean
    }
    ctx.beginPath()
    ctx.arc(x, y, dotR, 0, Math.PI * 2)
    ctx.fillStyle = `rgba(${r},${g},${b},${alpha})`
    ctx.fill()
  }
  ctx.restore()
}

const WHITE = [255, 255, 255]

export function resolveDotRgb(el, prop = "--brand-to", mix = 0.6, target = WHITE) {
  const fallback = [214, 232, 255]
  try {
    const cs = getComputedStyle(el)
    const raw = (prop.startsWith("--") ? cs.getPropertyValue(prop) : cs[prop] || "").trim()
    if (!raw) return fallback
    const canvas = document.createElement("canvas")
    canvas.width = 1
    canvas.height = 1
    const ctx = canvas.getContext("2d", { willReadFrequently: true })
    if (!ctx) return fallback
    const sentinel = "#010203"
    ctx.fillStyle = sentinel
    ctx.fillStyle = raw
    if (ctx.fillStyle === sentinel) return fallback
    ctx.fillRect(0, 0, 1, 1)
    const data = ctx.getImageData(0, 0, 1, 1).data
    return [data[0], data[1], data[2]].map((c, i) => Math.round(c + (target[i] - c) * mix))
  } catch {
    return fallback
  }
}
