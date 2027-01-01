
const SUFFIX = /\s+(?:uygulama(?:s[ıi])?\s+)?(?:projesi|proje|project)$/iu
const lower = (s) => String(s || "").toLocaleLowerCase("tr-TR")

export function cleanProjectName(name, code = "") {
  const raw = String(name || "").trim()
  const s = raw
    .replace(/_+/g, " ")
    .replace(/\s*[/\\]\s*/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(SUFFIX, "")
    .replace(/[\s\-–—:,.;]+$/u, "")
    .trim()
  if (!s) return raw
  if (!s.includes(" ") && lower(s) === lower(code)) return raw
  return s
}

export function projectNamePairs(S) {
  return S.projects
    .map((p) => ({ pid: p.id, code: p.code, old: p.name, nv: cleanProjectName(p.name, p.code) }))
    .filter((x) => x.nv && x.nv !== String(x.old || "").trim())
}

export function renameProjects(S, pairs) {
  for (const { pid, nv } of pairs) {
    const p = S.projects.find((x) => x.id === pid)
    const n = String(nv || "").trim()
    if (p && n) p.name = n
  }
}
