
export type DiscLayout = "column" | "row"

export const discLayoutFor = (width: number, height: number): DiscLayout =>
  height > 0 && width / height > 1.32 ? "row" : "column"

export const coverSide = (width: number, height: number) => Math.max(1, width, height)

export const PEEK = 3

export interface DiscPose {
  x: number
  y: number
  scale: number
}

export function discPose(width: number, height: number, layout: DiscLayout): DiscPose {
  const side = coverSide(width, height)
  if (layout === "row") return { x: -PEEK - width / 2, y: 0, scale: height / side }
  return { x: 0, y: -PEEK - height / 2, scale: width / side }
}

export function uprightDelta(angle: number): number {
  if (!Number.isFinite(angle)) return 0
  const a = ((angle % 360) + 360) % 360
  return a > 180 ? 360 - a : -a
}

const pad = (n: number) => String(n).padStart(2, "0")

export function formatElapsed(ms: number): string {
  const s = Math.max(0, Math.floor((Number.isFinite(ms) ? ms : 0) / 1000))
  const h = Math.floor(s / 3600)
  const m = Math.floor(s / 60) % 60
  return h ? `${h}:${pad(m)}:${pad(s % 60)}` : `${m}:${pad(s % 60)}`
}
