
export function resolveBrandBeamColors() {
  if (typeof document === "undefined") return null
  const tokens = [
    "--brand-via",
    "--brand-from",
    "--brand-to",
    "--brand-deep",
    "--brand-soft",
    "--brand-from",
    "--brand-to",
  ]
  try {
    const root = getComputedStyle(document.documentElement)
    const canvas = document.createElement("canvas")
    canvas.width = 1
    canvas.height = 1
    const ctx = canvas.getContext("2d", { willReadFrequently: true })
    if (!ctx) return null
    const out = []
    for (const token of tokens) {
      const raw = root.getPropertyValue(token).trim()
      if (!raw) continue
      ctx.clearRect(0, 0, 1, 1)
      ctx.fillStyle = "#000"
      ctx.fillStyle = raw
      ctx.fillRect(0, 0, 1, 1)
      const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data
      out.push(`rgb(${r}, ${g}, ${b})`)
    }
    return out.length ? out : null
  } catch {
    return null
  }
}
