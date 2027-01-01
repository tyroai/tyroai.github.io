
export function derivePeopleFromEvents(events, myAddress) {
  const mine = (myAddress ?? "").toLowerCase()
  const count = new Map()
  for (const e of events ?? []) {
    const seen = [
      ...(e.attendees ?? []),
      e.organizerAddress
        ? { name: e.organizer || e.organizerAddress, address: e.organizerAddress }
        : null,
    ].filter(Boolean)
    for (const a of seen) {
      const key = (a.address || "").toLowerCase()
      if (!key || key === mine) continue
      const hit = count.get(key)
      if (hit) hit.n += 1
      else count.set(key, { name: a.name || a.address, address: a.address, n: 1 })
    }
  }
  return [...count.values()].sort((a, b) => b.n - a.n || a.name.localeCompare(b.name, "tr"))
}

export function derivePeopleFromMessages(messages, myAddress) {
  const mine = (myAddress ?? "").toLowerCase()
  const count = new Map()
  for (const m of messages ?? []) {
    const key = (m.fromAddress || "").toLowerCase()
    if (!key || key === mine) continue
    const hit = count.get(key)
    if (hit) hit.n += 1
    else count.set(key, { name: m.from || m.fromAddress, address: m.fromAddress, n: 1 })
  }
  return [...count.values()].sort((a, b) => b.n - a.n || a.name.localeCompare(b.name, "tr"))
}

export function mergePeople(...lists) {
  const out = new Map()
  for (const list of lists) {
    for (const p of list ?? []) {
      const key = (p.address || "").toLowerCase()
      if (!key) continue
      const hit = out.get(key)
      if (hit) hit.n += p.n ?? 1
      else out.set(key, { ...p, n: p.n ?? 1 })
    }
  }
  return [...out.values()].sort((a, b) => b.n - a.n || a.name.localeCompare(b.name, "tr"))
}
