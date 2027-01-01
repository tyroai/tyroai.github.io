
const same = (a, b) => (a || "").toLowerCase() === (b || "").toLowerCase()

export function ownerRecipients(items, ownersOfCenter) {
  const people = new Map()
  const unowned = []
  for (const item of items) {
    const owners = ownersOfCenter(item.subject)
    if (owners.length === 0) unowned.push(item.subject)
    for (const o of owners) people.set(o.upn.toLowerCase(), { name: o.name, address: o.upn })
  }
  return { recipients: [...people.values()], unowned }
}

export function planDeliveries({ mode, to, items, ownersOfCenter }) {
  if (mode !== "separate" || to.length < 2) return [{ to, items }]
  return to.map((person) => {
    const own = items.filter((item) => ownersOfCenter(item.subject).some((o) => same(o.upn, person.address)))
    return { to: [person], items: own.length ? own : items }
  })
}
