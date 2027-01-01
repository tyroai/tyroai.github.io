let active = null
const passed = new Set()

export function claim(owner, close) {
  if (active && active.owner !== owner) {
    passed.add(active.owner)
    active.close()
  }
  active = { owner, close }
}

export function release(owner) {
  if (active?.owner === owner) active = null
}

export function handedOff(owner) {
  return passed.delete(owner)
}
