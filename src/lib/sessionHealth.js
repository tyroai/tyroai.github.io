import { isSilentRenewalFailure, probeSession } from "./sessionExpiry"

const COOLDOWN = 60_000
const IDLE = 30 * 60_000
let expired = false
let checking = false
let lastCheck = -Infinity
let retryOnline = false
const listeners = new Set()
const scopeChecks = new Map()

export const isSessionExpired = () => expired

export function subscribeSession(cb) {
  listeners.add(cb)
  return () => listeners.delete(cb)
}

function set(next) {
  if (expired === next) return
  expired = next
  for (const cb of listeners) cb()
}

const CERTAIN = /refresh_token_expired|no_tokens_found/
const certain = (error) => CERTAIN.test(error?.errorCode ?? "") || isSilentRenewalFailure(error)

const verdictOf = (v) => (v === true ? "alive" : v === false ? "dead" : v)

export async function suspectSession(
  instance,
  now = Date.now(),
  probe = probeSession,
  error = null,
  scopes = null,
) {
  if (certain(error)) {
    set(true)
    return
  }
  if (scopes?.length) return suspectScopes(instance, now, probe, scopes)
  if (checking || expired || now - lastCheck < COOLDOWN) return
  checking = true
  lastCheck = now
  try {
    const verdict = verdictOf(await probe(instance))
    retryOnline = verdict === "unknown"
    if (retryOnline) lastCheck = -Infinity
    else set(verdict === "dead")
  } finally {
    checking = false
  }
}

async function suspectScopes(instance, now, probe, scopes) {
  if (expired) return
  const key = [...scopes].sort().join(" ")
  if (now - (scopeChecks.get(key) ?? -Infinity) < COOLDOWN) return
  scopeChecks.set(key, now)
  if (verdictOf(await probe(instance, scopes)) === "dead") set(true)
}

export function sessionRestored() {
  scopeChecks.clear()
  lastCheck = -Infinity
  retryOnline = false
  set(false)
}

export function watchSession(instance, win = globalThis.window, now = () => Date.now()) {
  if (!win?.addEventListener) return () => {}
  const doc = win.document
  let lastSeen = now()
  const seen = () => {
    const t = now()
    if (t - lastSeen >= IDLE) suspectSession(instance, t)
    lastSeen = t
  }
  const onVisibility = () => {
    if (doc?.visibilityState === "hidden") lastSeen = now()
    else seen()
  }
  const onOnline = () => {
    if (retryOnline) suspectSession(instance, now())
  }
  const opts = { passive: true, capture: true }
  doc?.addEventListener("visibilitychange", onVisibility)
  win.addEventListener("pointerdown", seen, opts)
  win.addEventListener("keydown", seen, opts)
  win.addEventListener("online", onOnline)
  return () => {
    doc?.removeEventListener("visibilitychange", onVisibility)
    win.removeEventListener("pointerdown", seen, opts)
    win.removeEventListener("keydown", seen, opts)
    win.removeEventListener("online", onOnline)
  }
}
