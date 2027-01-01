
export function isNewer(a, b) {
  if (!a?.etag || !b?.etag || a.etag === b.etag) return false
  const ta = Date.parse(a.modifiedOn ?? "")
  const tb = Date.parse(b.modifiedOn ?? "")
  return Number.isNaN(ta) || Number.isNaN(tb) ? true : ta > tb
}
