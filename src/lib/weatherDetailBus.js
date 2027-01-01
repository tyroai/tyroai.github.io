
const listeners = new Set()

export function openWeatherDetail() {
  for (const fn of listeners) fn()
}

export function onWeatherDetail(fn) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}
