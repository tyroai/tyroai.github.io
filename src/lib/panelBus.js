const owners = new Map()

export function onPanelRequest(name, claim) {
  let set = owners.get(name)
  if (!set) owners.set(name, (set = new Set()))
  set.add(claim)
  return () => set.delete(claim)
}

export function requestPanel(name) {
  for (const claim of owners.get(name) ?? []) if (claim()) return true
  return false
}
