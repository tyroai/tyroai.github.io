
const listeners = new Set()

export function openMeetingSummary(event) {
  for (const fn of listeners) fn(event)
}

export function onMeetingSummary(fn) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}
