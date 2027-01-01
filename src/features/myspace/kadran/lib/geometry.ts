
export type Point = [number, number]

export function pt(r: number, a: number): Point {
  const t = (a * Math.PI) / 180
  return [+(r * Math.sin(t)).toFixed(2), +(-r * Math.cos(t)).toFixed(2)]
}

export const angS = (m: number): number => ((((m % 720) + 720) % 720) / 720) * 360

export function arcS(r: number, m1: number, m2: number): string {
  const a1 = angS(m1)
  const sw = ((m2 - m1) / 720) * 360
  const [x1, y1] = pt(r, a1)
  const [x2, y2] = pt(r, a1 + sw)
  return `M${x1} ${y1}A${r} ${r} 0 ${sw > 180 ? 1 : 0} 1 ${x2} ${y2}`
}

export function angleToMinute(ang: number): number {
  return 480 + ((((ang - 240) % 360) + 360) % 360) * 2
}

export function pointerAngle(x: number, y: number, cx: number, cy: number): number {
  const a = (Math.atan2(x - cx, -(y - cy)) * 180) / Math.PI
  return (a + 360) % 360
}

export const near = (a: number, z: number, within = 38): boolean =>
  Math.abs(((a - z + 540) % 360) - 180) < within

export function laneGeom(x: { lane?: number; lanes?: number }, r: number, w: number): Point {
  if (!x.lanes || x.lanes < 2) return [r, w]
  const band = w + 4
  const lw = band / x.lanes - 1.5
  const l = Math.min(x.lane ?? 0, x.lanes - 1)
  return [r + band / 2 - (l + 0.5) * (band / x.lanes), lw]
}

export function palRgb(pal: number[][], t: number): number[] {
  if (pal.length < 2) return pal[0] ?? [0, 0, 0]
  const x = Math.max(0, Math.min(1, t)) * (pal.length - 1)
  const i = Math.min(pal.length - 2, Math.floor(x))
  const f = x - i
  return pal[i].map((v, k) => Math.round(v + (pal[i + 1][k] - v) * f))
}

export function palAt(pal: number[][], t: number): string {
  if (!pal.length) return "currentColor"
  return `rgb(${palRgb(pal, t).join(",")})`
}
