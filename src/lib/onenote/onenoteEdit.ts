
import { imageTag, insertCommands } from "./onenoteImageInsert"
import type { ImageInsert } from "./onenoteImageInsert"

const TEXT_TAGS = new Set(["p", "h1", "h2", "h3", "h4", "h5", "h6", "li"])
const READONLY_TAGS = new Set(["table", "img", "object", "iframe"])
const INLINE = new Set(["b", "strong", "i", "em", "u", "br", "a"])

export interface EditBlock {
  id: string | null
  tag: string
  dataTag: string | null
  html: string
  kind: "text" | "readonly"
  what?: "image" | "table" | "file"
  list?: ListKind
  listId?: string | null
}

export type ListKind = "ul" | "ol"

export interface BlockFormat {
  tag?: string
  list?: ListKind | null
  dataTag?: string | null
}

const TODO_TAG = /^to-do(:completed)?$/

export interface EditableDoc {
  title: string
  blocks: EditBlock[]
}

const escapeText = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
const escapeAttr = (s: string) => escapeText(s).replace(/"/g, "&quot;")

function safeHref(href: string | null): string | null {
  if (!href) return null
  try {
    const u = new URL(href, "https://x.invalid")
    return u.protocol === "https:" || u.protocol === "mailto:" ? u.href : null
  } catch {
    return null
  }
}

function inlineOf(node: Node): string {
  let out = ""
  node.childNodes.forEach((child) => {
    if (child.nodeType === 3) {
      out += escapeText(child.textContent ?? "")
      return
    }
    if (child.nodeType !== 1) return
    const el = child as Element
    const tag = el.tagName.toLowerCase()
    if (tag === "br") {
      out += "<br>"
      return
    }
    const inner = inlineOf(el)
    if (!INLINE.has(tag)) {
      out += inner
      return
    }
    if (tag === "a") {
      const href = safeHref(el.getAttribute("href"))
      out += href ? `<a href="${escapeAttr(href)}">${inner}</a>` : inner
      return
    }
    const norm = tag === "strong" ? "b" : tag === "em" ? "i" : tag
    out += inner ? `<${norm}>${inner}</${norm}>` : ""
  })
  return out
}

export function sanitizeInline(html: string): string {
  const doc = new DOMParser().parseFromString(`<body>${html}</body>`, "text/html")
  return inlineOf(doc.body)
    .replace(/(<br>)+$/, "")
    .trim()
}

export function parseEditable(raw: string): EditableDoc {
  const doc = new DOMParser().parseFromString(raw, "text/html")
  const title = (doc.querySelector("title")?.textContent ?? "").trim()
  const blocks: EditBlock[] = []
  const walk = (node: Element) => {
    for (const el of Array.from(node.children)) {
      const tag = el.tagName.toLowerCase()
      if (READONLY_TAGS.has(tag)) {
        const what = tag === "table" ? "table" : tag === "img" ? "image" : "file"
        blocks.push({ id: null, tag, dataTag: null, html: "", kind: "readonly", what })
        continue
      }
      if (TEXT_TAGS.has(tag)) {
        const nested = Array.from(el.children).filter((c) => /^(ul|ol)$/i.test(c.tagName))
        const clone = el.cloneNode(true) as Element
        clone.querySelectorAll("ul,ol").forEach((n) => n.remove())
        const html = sanitizeInline(clone.innerHTML)
        if (html) {
          const id = el.getAttribute("id")
          const parent = el.parentElement?.tagName.toLowerCase()
          blocks.push({
            id: id || null,
            tag,
            dataTag: el.getAttribute("data-tag"),
            html,
            kind: id ? "text" : "readonly",
            ...(tag === "li" && {
              list: parent === "ol" ? "ol" : "ul",
              listId: el.parentElement?.getAttribute("id") || null,
            }),
          })
        }
        nested.forEach(walk)
        continue
      }
      walk(el)
    }
  }
  walk(doc.body)
  return { title, blocks }
}

export interface PatchCommand {
  target: string
  action: "replace" | "append" | "insert"
  position?: "after" | "before"
  content: string
}

export type CommandKind = "title" | "text" | "image" | "note"

export function commandKind(c: PatchCommand): CommandKind {
  if (c.target === "title") return "title"
  if (c.content.startsWith("<img")) return "image"
  return c.action === "replace" ? "text" : "note"
}

export interface EditChanges {
  title: string
  edits: Map<string, string>
  formats?: Map<string, BlockFormat>
  append: string
  images?: ImageInsert[]
}

const dataTagAttr = (tag: string | null | undefined) =>
  tag ? ` data-tag="${escapeAttr(tag)}"` : ""
const todoAttr = (tag: string | null) => dataTagAttr(tag && TODO_TAG.test(tag) ? tag : null)

function blockHtml(block: EditBlock, inner: string, format: BlockFormat | undefined): string {
  const dataTag = dataTagAttr(format && "dataTag" in format ? format.dataTag : block.dataTag)
  if (block.tag === "li") return `<li${dataTag}>${inner}</li>`
  if (format?.list) return `<${format.list}><li${dataTag}>${inner}</li></${format.list}>`
  const tag = format?.tag ?? block.tag
  return `<${tag}${dataTag}>${inner}</${tag}>`
}

const BLOCK_TAGS = /^(p|div|h[1-6]|ul|ol|li|blockquote)$/

export function appendBlocksOf(html: string): string[] {
  const doc = new DOMParser().parseFromString(`<body>${html}</body>`, "text/html")
  const out: string[] = []
  let run = ""
  const flush = () => {
    const inner = sanitizeInline(run)
    if (inner) out.push(`<p>${inner}</p>`)
    run = ""
  }
  const items = (list: Element, into: string[]) => {
    for (const li of Array.from(list.children)) {
      if (/^(ul|ol)$/i.test(li.tagName)) {
        items(li, into)
        continue
      }
      const clone = li.cloneNode(true) as Element
      clone.querySelectorAll("ul,ol").forEach((n) => n.remove())
      const inner = sanitizeInline(clone.innerHTML)
      if (inner) into.push(`<li${todoAttr(li.getAttribute("data-tag"))}>${inner}</li>`)
      li.querySelectorAll(":scope > ul, :scope > ol").forEach((n) => items(n, into))
    }
  }
  const walk = (node: Element) => {
    node.childNodes.forEach((child) => {
      if (child.nodeType !== 1) {
        if (child.nodeType === 3) run += escapeText(child.textContent ?? "")
        return
      }
      const el = child as Element
      const tag = el.tagName.toLowerCase()
      if (tag === "img") {
        flush()
        const img = imageTag(
          el.getAttribute("src") ?? "",
          Number(el.getAttribute("width") || (el as HTMLImageElement).naturalWidth),
          Number(el.getAttribute("height") || (el as HTMLImageElement).naturalHeight),
          el.getAttribute("alt") ?? "",
        )
        if (img) out.push(img)
        return
      }
      if (!BLOCK_TAGS.test(tag)) {
        run += el.outerHTML
        return
      }
      flush()
      if (tag === "ul" || tag === "ol") {
        const lis: string[] = []
        items(el, lis)
        if (lis.length) out.push(`<${tag}>${lis.join("")}</${tag}>`)
        return
      }
      const nested = Array.from(el.children).some(
        (c) => /^img$/i.test(c.tagName) || BLOCK_TAGS.test(c.tagName.toLowerCase()),
      )
      if (nested) {
        walk(el)
        flush()
        return
      }
      const inner = sanitizeInline(el.innerHTML)
      if (!inner) return
      const head = /^h[1-6]$/.test(tag) ? `h${Math.min(Number(tag[1]), 3)}` : "p"
      out.push(`<${head}${todoAttr(el.getAttribute("data-tag"))}>${inner}</${head}>`)
    })
  }
  walk(doc.body)
  flush()
  return out
}

export function buildPatch(doc: EditableDoc, changes: EditChanges): PatchCommand[] {
  const out: PatchCommand[] = [...insertCommands(doc, changes.images ?? [])]
  const title = changes.title.replace(/\s+/g, " ").trim()
  if (title && title !== doc.title)
    out.push({ target: "title", action: "replace", content: escapeText(title) })
  for (const block of doc.blocks) {
    if (block.kind !== "text" || !block.id) continue
    const edited = changes.edits.get(block.id)
    const format = changes.formats?.get(block.id)
    if (edited === undefined && !format) continue
    const clean = edited === undefined ? block.html : sanitizeInline(edited)
    const next = blockHtml(block, clean, format)
    if (next === blockHtml(block, block.html, undefined)) continue
    out.push({ target: block.id, action: "replace", content: next })
  }
  for (const p of appendBlocksOf(changes.append))
    out.push({ target: "body", action: "append", content: p })
  return out.map((c) => ({ ...c, content: c.content.replace(/<br>/g, "<br />") }))
}
