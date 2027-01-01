import type { EditableDoc } from "./onenoteEdit"

const SHOW_MAX = 800
const DATA_URL = /^data:image\/(png|jpeg|gif|webp);base64,[a-z0-9+/=]+$/i

export interface ImageInsert {
  after: string
  src: string
  width: number
  height: number
  alt?: string
}

const escapeAttr = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")

export function imageTag(src: string, width: number, height: number, alt = ""): string | null {
  if (!DATA_URL.test(src) || !(width > 0) || !(height > 0)) return null
  const w = Math.min(Math.round(width), SHOW_MAX)
  const h = Math.max(1, Math.round((height * w) / width))
  return `<img src="${src}" alt="${escapeAttr(alt)}" width="${w}" height="${h}" />`
}

export function insertCommands(doc: EditableDoc, inserts: ImageInsert[]) {
  const byId = new Map(doc.blocks.filter((b) => b.id).map((b) => [b.id as string, b]))
  const out: { target: string; action: "insert"; position: "after"; content: string }[] = []
  for (const ins of [...inserts].reverse()) {
    const block = byId.get(ins.after)
    const content = imageTag(ins.src, ins.width, ins.height, ins.alt)
    if (!block || !content) continue
    const target = block.tag === "li" ? block.listId : block.id
    if (target) out.push({ target, action: "insert", position: "after", content })
  }
  return out
}
