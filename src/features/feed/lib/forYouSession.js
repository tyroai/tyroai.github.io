let state = { key: null, opened: new Set(), todo: new Map() }
const listeners = new Set()

function emit() {
  for (const fn of listeners) fn()
}

export function subscribe(fn) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

export function getSnapshot() {
  return state
}

function own(key) {
  if (state.key !== key) state = { key, opened: new Set(), todo: new Map() }
}

export function markOpened(key, id) {
  if (!key || !id) return
  own(key)
  if (state.opened.has(id)) return
  state = { ...state, opened: new Set([...state.opened, id]) }
  emit()
}

export function setHandoff(key, id, entry) {
  if (!key || !id) return
  own(key)
  const todo = new Map(state.todo)
  if (entry) todo.set(id, entry)
  else todo.delete(id)
  state = { ...state, todo }
  emit()
}

export function clearForYouSession() {
  state = { key: null, opened: new Set(), todo: new Map() }
  emit()
}
