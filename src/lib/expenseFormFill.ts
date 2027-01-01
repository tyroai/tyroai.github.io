
export interface FormPerson {
  name?: string | null
  personnel?: string | null
  department?: string | null
  position?: string | null
}

export interface ExpenseFill {
  employee?: FormPerson | null
  manager?: FormPerson | null
}

const KEYS = ["name", "personnel", "department", "position"] as const
const DASH = "—"

const ESC: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#x27;",
}
const UNESC: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  "#x27": "'",
  "#39": "'",
}

const esc = (v: string) => v.replace(/[&<>"']/g, (c) => ESC[c] ?? c)
const text = (v: unknown) => String(v ?? "").trim()

const cellRe = (key: string) =>
  new RegExp(`<span(?: class="empty")? data-f="${key}"([^>]*)>([^<]*)</span>`)

function setCell(html: string, key: string, value: string): string {
  return html.replace(
    cellRe(key),
    (_m, attrs: string) => `<span data-f="${key}"${attrs}>${esc(value)}</span>`,
  )
}

export function expenseFormValue(html: string, key: string): string {
  const raw = String(html).match(cellRe(key))?.[2] ?? ""
  const value = raw
    .replace(/&(amp|lt|gt|quot|#x27|#39);/g, (_m, e: string) => UNESC[e] ?? _m)
    .trim()
  return value === DASH ? "" : value
}

export function isFillableExpenseForm(html: unknown): html is string {
  return typeof html === "string" && html.includes('data-f="emp-name"')
}

export function expenseFormUpn(html: string): string {
  return String(html).match(/<main[^>]*\sdata-upn="([^"]+)"/)?.[1] ?? ""
}

const fold = (v: string) =>
  v
    .toLocaleLowerCase("tr")
    .replace(/ı/g, "i")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/\s+/g, " ")
    .trim()

const BOX_RE = /<section class="box"><h2>[^<]*<\/h2>(?:(?!<\/section>)[\s\S])*<\/section>/g

const MANAGER_HEADING = "Bağlı Olduğu Kişi"

function addManagerBox(html: string): string {
  if (html.includes('data-f="mgr-name"')) return html
  let added = false
  const out = html.replace(BOX_RE, (box) => {
    if (added || !box.includes('data-f="emp-name"')) return box
    added = true
    const mgr = box
      .replace(/<h2>[^<]*<\/h2>/, `<h2>${MANAGER_HEADING}</h2>`)
      .replace(/data-f="emp-/g, 'data-f="mgr-')
      .replace(
        /<span(?: class="empty")? data-f="(mgr-[a-z]+)"[^>]*>[^<]*<\/span>/g,
        (_m, key: string) => `<span data-f="${key}">${DASH}</span>`,
      )
    return box + mgr
  })
  return added ? out : html
}

export function fillExpenseForm(html: string, fill: ExpenseFill = {}): string {
  if (!isFillableExpenseForm(html)) return html
  let out = html
  const employee = fill.employee ?? {}
  for (const key of KEYS) {
    const value = text(employee[key])
    if (value) out = setCell(out, `emp-${key}`, value)
  }
  const manager = fill.manager
  if (!manager || !text(manager.name)) return out
  const known = expenseFormValue(out, "mgr-name")
  if (known && fold(known) !== fold(text(manager.name))) return out
  out = addManagerBox(out)
  for (const key of KEYS) {
    const value = text(manager[key])
    if (value) out = setCell(out, `mgr-${key}`, value)
  }
  return out
}

export function formPersonFromGraph(user: unknown): FormPerson | null {
  if (!user || typeof user !== "object") return null
  const u = user as Record<string, unknown>
  const person = {
    name: text(u.displayName),
    personnel: text(u.employeeId),
    department: text(u.department),
    position: text(u.jobTitle),
  }
  return person.name ? person : null
}
