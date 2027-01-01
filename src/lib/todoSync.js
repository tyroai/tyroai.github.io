const subscribers = new Set()

export function onTodoChanged(fn) {
  subscribers.add(fn)
  return () => subscribers.delete(fn)
}

export function notifyTodoChanged(source) {
  for (const fn of subscribers) {
    try {
      fn(source)
    } catch {
    }
  }
}
