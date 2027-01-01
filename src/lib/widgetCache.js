import { STATUS } from "@/lib/graph"
import { onSessionClear } from "@/lib/sessionCache"

const cache = new Map()
let generation = 0
const watchers = new Set()
const notify = () => {
  for (const fn of watchers) fn()
}

const FAIL_MS = 90_000

export function cached(key, ttl, load) {
  const hit = cache.get(key)
  if (hit?.promise) return hit.promise
  if (hit?.failed && Date.now() - hit.at < FAIL_MS) return Promise.resolve(hit.value)
  if (hit && !hit.failed && Date.now() - hit.at < ttl) return Promise.resolve(hit.value)
  const gen = generation
  const promise = load().then(
    (value) => {
      if (gen !== generation) return value
      if (value?.status === STATUS.ready) cache.set(key, { at: Date.now(), value })
      else cache.set(key, { at: Date.now(), value, failed: true })
      notify()
      return value
    },
    () => {
      const value = { status: STATUS.error }
      if (gen === generation) cache.set(key, { at: Date.now(), value, failed: true })
      return value
    },
  )
  cache.set(key, { ...hit, promise })
  return promise
}

export function forgetWidget(key) {
  cache.delete(key)
}

export function clearWidgetCache() {
  generation += 1
  cache.clear()
  notify()
}
onSessionClear(clearWidgetCache)

export function peekWidget(prefix) {
  let best = null
  for (const [key, hit] of cache) {
    if (key.startsWith(prefix) && hit.value && !hit.failed && (!best || hit.at > best.at))
      best = hit
  }
  return best?.value ?? null
}

export function watchWidgetCache(fn) {
  watchers.add(fn)
  return () => watchers.delete(fn)
}

export function updateWidget(prefix, fn) {
  for (const [key, hit] of cache) {
    if (key.startsWith(prefix) && hit.value && !hit.failed)
      cache.set(key, { ...hit, value: fn(hit.value) })
  }
  notify()
}
