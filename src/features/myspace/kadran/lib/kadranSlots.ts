export type Slot = [id: string, zone: "left" | "main", wide?: boolean]
export interface LayoutItem {
  id: string
  zone?: string
  wide?: boolean
  stack?: string[]
}

const HERO: Slot[] = [
  ["ask", "left"],
  ["tyro-kadran", "main"],
]
const ROOM = 6
const SKIP = new Set(["tyro-welcome", "ask", "tyro-kadran"])

export function fitKadran(items: LayoutItem[]): Slot[] {
  const out: Slot[] = [...HERO]
  let wide = 0
  let narrow = 0
  for (const x of items) {
    const id = Array.isArray(x.stack) ? x.stack[0] : x.id
    if (!id || SKIP.has(id)) continue
    if (x.wide) {
      if (2 * (wide + 1) + narrow > ROOM || wide >= 2) continue
      wide += 1
      out.push([id, "main", true])
    } else {
      if (2 * wide + narrow + 1 > ROOM) continue
      narrow += 1
      out.push([id, "main"])
    }
  }
  return out
}

export const MESAI: Slot[] = [
  ...HERO,
  ["next-meeting", "main"],
  ["help", "main"],
  ["rhythm", "main", true],
  ["focus", "main", true],
]

export const kadranKey = (scene: string): string =>
  scene === "day" ? "tyro-kadran-scene-day-v4" : `tyro-kadran-scene-${scene}-v2`
