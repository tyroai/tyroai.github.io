
const esc = (v) =>
  String(v ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#x27;" })[c],
  )

const cellRe = (key) =>
  new RegExp(
    `<span(?: class="empty")? data-f="${key}"([^>]*)>(?:[^<]|<small>[^<]*</small>)*</span>`,
  )

function setCell(html, key, value) {
  const text = String(value ?? "").trim()
  if (!text) return html
  return html.replace(
    cellRe(key),
    (_, attrs) => `<span data-f="${key}"${attrs}>${esc(text)}</span>`,
  )
}

const UNESC = { amp: "&", lt: "<", gt: ">", quot: '"', "#x27": "'", "#39": "'" }

export function leaveFormValue(html, key) {
  const m = String(html).match(cellRe(key))
  if (!m || m[0].startsWith('<span class="empty"')) return ""
  return m[0]
    .replace(/^<span[^>]*>/, "")
    .replace(/<\/span>$/, "")
    .replace(/<small>[^<]*<\/small>/g, "")
    .replace(/&(amp|lt|gt|quot|#x27|#39);/g, (_, e) => UNESC[e])
    .trim()
}

export function leaveFormUpn(html) {
  return String(html).match(/<main[^>]*\sdata-upn="([^"]+)"/)?.[1] ?? ""
}

export function isFillableLeaveForm(html) {
  return typeof html === "string" && html.includes('data-f="company"')
}

const SUB_RE = /<p class="sub">([^<]*) · Sicil No ([^<]*)<\/p>/
const TITLE_RE = /<title>Personel İzin\/Görev Formu · [^<]*<\/title>/
const SIGN_NAME_RE = /(<span>Personel İmzası<\/span><\/div><p>)[^<]*(<\/p>)/

function setName(html, value) {
  const name = esc(String(value ?? "").trim())
  if (!name) return html
  return setCell(html, "name", value)
    .replace(SUB_RE, (_, _old, no) => `<p class="sub">${name} · Sicil No ${no}</p>`)
    .replace(TITLE_RE, () => `<title>Personel İzin/Görev Formu · ${name}</title>`)
    .replace(SIGN_NAME_RE, (_, open, close) => `${open}${name}${close}`)
}

function setPersonnel(html, value) {
  const no = esc(String(value ?? "").trim())
  if (!no) return html
  return html.replace(SUB_RE, (_, name) => `<p class="sub">${name} · Sicil No ${no}</p>`)
}

export function fillLeaveForm(html, values = {}) {
  if (!isFillableLeaveForm(html)) return html
  let out = setPersonnel(setName(html, values.name), values.personnel)
  for (const key of ["hire", "company", "department", "position"])
    out = setCell(out, key, values[key])
  return out
}
