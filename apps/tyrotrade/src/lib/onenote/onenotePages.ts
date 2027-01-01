
export interface RawOneNotePage {
  id?: string
  title?: string | null
  lastModifiedDateTime?: string | null
  createdDateTime?: string | null
  links?: { oneNoteWebUrl?: { href?: string | null } | null } | null
  parentSection?: { id?: string | null; displayName?: string | null } | null
  parentNotebook?: { id?: string | null; displayName?: string | null } | null
}

export interface OneNotePage {
  id: string
  title: string
  edited: Date | null
  webUrl: string | null
  notebookId: string | null
  notebook: string
  sectionId: string | null
  section: string
}

export interface OneNoteNotebook {
  id: string
  name: string
  count: number
}

export const PAGE_TOP = 100

const ORDER = "$orderby=lastModifiedDateTime%20desc"

export const SEARCH_TOP = 20
export const SEARCH_MIN = 2
const SEARCH_MAX_WORDS = 4
const SEARCH_MAX_LENGTH = 60

export function titleFilter(raw: string): string {
  const q = String(raw ?? "").trim().slice(0, SEARCH_MAX_LENGTH)
  if (q.length < SEARCH_MIN) return ""
  const quote = (w: string) => w.replace(/'/g, "''")
  return q
    .split(/\s+/)
    .slice(0, SEARCH_MAX_WORDS)
    .map((w) => `(contains(tolower(title),'${quote(w.toLowerCase())}') or contains(title,'${quote(w)}'))`)
    .join(" and ")
}

export function pageQueries(filter = ""): readonly string[] {
  const f = filter ? `&$filter=${encodeURIComponent(filter)}` : ""
  const base = `/me/onenote/pages?$top=${filter ? SEARCH_TOP : PAGE_TOP}`
  const rich = `${base}&${ORDER}${f}`
  const list = [
    rich +
      "&$select=id,title,lastModifiedDateTime,links" +
      "&$expand=parentSection($select=id,displayName),parentNotebook($select=id,displayName)",
    `${rich}&$expand=parentSection,parentNotebook`,
    rich,
  ]
  return filter ? [...list, `${base}${f}`] : list
}

export const PAGE_QUERIES: readonly string[] = pageQueries()

export const CHUNK = 10
export const MAX_SECTIONS = 30
export const SECTION_LIST_QUERIES: readonly string[] = [
  `/me/onenote/sections?$top=${MAX_SECTIONS}&${ORDER}` +
    "&$select=id,displayName,lastModifiedDateTime&$expand=parentNotebook($select=id,displayName)",
  `/me/onenote/sections?$top=${MAX_SECTIONS}&${ORDER}`,
  `/me/onenote/sections?$top=${MAX_SECTIONS}`,
]

export const RECENT_NOTEBOOKS = 4
export const NOTEBOOK_QUERIES: readonly string[] = [
  `/me/onenote/notebooks?$top=10&${ORDER}&$select=id,displayName,lastModifiedDateTime`,
  "/me/onenote/notebooks?$top=10",
]
export const notebookSectionsQuery = (notebookId: string): string =>
  `/me/onenote/notebooks/${encodeURIComponent(notebookId)}/sections?$select=id,displayName,lastModifiedDateTime`

export const sectionPagesQuery = (sectionId: string, filter = ""): string =>
  `/me/onenote/sections/${encodeURIComponent(sectionId)}/pages?$top=${CHUNK}` +
  (filter ? `&$filter=${encodeURIComponent(filter)}` : `&${ORDER}`) +
  "&$select=id,title,lastModifiedDateTime,createdDateTime,links"

export interface RawOneNoteSection {
  id?: string
  displayName?: string | null
  lastModifiedDateTime?: string | null
  parentNotebook?: { id?: string | null; displayName?: string | null } | null
}

export function recentSections(raw: unknown, count: number): RawOneNoteSection[] {
  const list = Array.isArray(raw) ? (raw as RawOneNoteSection[]) : []
  const stamp = (s: RawOneNoteSection) => Date.parse(s.lastModifiedDateTime ?? "") || 0
  return list
    .filter((s) => s && typeof s.id === "string" && s.id)
    .sort((a, b) => stamp(b) - stamp(a))
    .slice(0, count)
}

export function withParents(raw: unknown, section: RawOneNoteSection): RawOneNotePage[] {
  const list = Array.isArray(raw) ? (raw as RawOneNotePage[]) : []
  return list.map((p) => ({
    ...p,
    parentSection: { id: section.id, displayName: section.displayName },
    parentNotebook: section.parentNotebook ?? null,
  }))
}

export function safeWebUrl(href: unknown): string | null {
  if (typeof href !== "string") return null
  try {
    const u = new URL(href)
    if (u.protocol !== "https:") return null
    const host = u.hostname.toLowerCase()
    const ok =
      host.endsWith(".sharepoint.com") ||
      host.endsWith(".onenote.com") ||
      host === "onenote.com" ||
      host.endsWith(".live.com") ||
      host.endsWith(".office.com")
    return ok ? u.href : null
  } catch {
    return null
  }
}

function toDate(value: unknown): Date | null {
  if (typeof value !== "string" || !value) return null
  const d = new Date(value)
  return Number.isNaN(d.getTime()) ? null : d
}

const clean = (s: unknown): string => (typeof s === "string" ? s.replace(/\s+/g, " ").trim() : "")

export function mapPages(raw: unknown): OneNotePage[] {
  const list = Array.isArray(raw) ? (raw as RawOneNotePage[]) : []
  const out: OneNotePage[] = []
  for (const p of list) {
    if (!p || typeof p.id !== "string" || !p.id) continue
    const edited = toDate(p.lastModifiedDateTime) ?? toDate(p.createdDateTime)
    out.push({
      id: p.id,
      title: clean(p.title),
      edited,
      webUrl: safeWebUrl(p.links?.oneNoteWebUrl?.href),
      notebookId: clean(p.parentNotebook?.id) || null,
      notebook: clean(p.parentNotebook?.displayName),
      sectionId: clean(p.parentSection?.id) || null,
      section: clean(p.parentSection?.displayName),
    })
  }
  return out.sort((a, b) => (b.edited?.getTime() ?? 0) - (a.edited?.getTime() ?? 0))
}

export function notebooksOf(pages: readonly OneNotePage[]): OneNoteNotebook[] {
  const byId = new Map<string, OneNoteNotebook>()
  for (const p of pages) {
    if (!p.notebookId) continue
    const hit = byId.get(p.notebookId)
    if (hit) hit.count += 1
    else byId.set(p.notebookId, { id: p.notebookId, name: p.notebook, count: 1 })
  }
  return [...byId.values()]
}

export function filterPages(pages: readonly OneNotePage[], notebookId: string | null) {
  if (!notebookId || !pages.some((p) => p.notebookId === notebookId)) return [...pages]
  return pages.filter((p) => p.notebookId === notebookId)
}

export function crumbOf(p: Pick<OneNotePage, "notebook" | "section">): string {
  return [p.notebook, p.section].filter(Boolean).join(" › ")
}
