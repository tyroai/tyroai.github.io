export const FIND_SCOPES = [
  "all",
  "people",
  "offices",
  "onedrive",
  "sharepoint",
  "corporate",
  "mail",
  "onenote",
]

export const VERTICALS = ["people", "offices"]

export const verticalOf = (fsrc) => (VERTICALS.includes(fsrc) ? fsrc : null)

export function withScope(params, scope) {
  const p = new URLSearchParams(params)
  p.delete("floc")
  p.delete("forg")
  if (scope === "all") p.delete("fsrc")
  else p.set("fsrc", scope)
  return p
}

export function withOrg(params, id) {
  const p = withScope(params, "people")
  p.set("forg", id)
  return p
}

export const orgPath = (id) => `/find?fsrc=people&forg=${encodeURIComponent(id)}`

export function findRedirect(search) {
  const p = new URLSearchParams(search)
  if (p.get("sec") !== "docs") return null
  p.delete("sec")
  const rest = p.toString()
  return rest ? `?${rest}` : ""
}

let peopleFilter = null
const listeners = new Set()

export const getPeopleFilter = () => peopleFilter

export function setPeopleFilter(next) {
  peopleFilter = next
  for (const cb of listeners) cb()
}

export function subscribePeopleFilter(cb) {
  listeners.add(cb)
  return () => listeners.delete(cb)
}
