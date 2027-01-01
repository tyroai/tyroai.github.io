export function uniqueAttendees(event) {
  const seen = new Set()
  const out = []
  for (const a of event?.attendees ?? []) {
    const key = (a.address || a.name || "").toLowerCase()
    if (!key || seen.has(key)) continue
    seen.add(key)
    out.push(a)
  }
  return out
}
