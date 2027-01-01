import { useEffect, useRef, useState } from "react"
import { useMsal } from "@azure/msal-react"
import { photoFromBlob } from "@/lib/initialsPhoto"
import { CONSENT_CODES, STATUS, tokenDenied } from "@/lib/graph"
import { isMsalConfigured } from "@/lib/msal"
import { knownNoPhoto, rememberNoPhoto } from "@/lib/noPhotoMemo"
import { fetchPhotoBatch } from "@/lib/photoBatch"
import { onSessionClear } from "@/lib/sessionCache"


const cache = new Map()
const inflight = new Map()
const listeners = new Set()

let scopeUnavailable = false

const slot = (size, address) => `${size}|${address}`

export function clearPeoplePhotoCache() {
  cache.clear()
  inflight.clear()
  scopeUnavailable = false
  notify()
}
onSessionClear(clearPeoplePhotoCache)

function notify() {
  for (const cb of listeners) cb()
}

async function apply(size, address, res) {
  const at = slot(size, address)
  if (res?.status === STATUS.ready) {
    cache.set(at, await photoFromBlob(res.blob))
    return
  }
  if (!res) return
  if (tokenDenied(res)) {
    if (CONSENT_CODES.test(res.error ?? "")) {
      scopeUnavailable = true
      cache.set(at, null)
    }
    return
  }
  if (!res.httpStatus || res.httpStatus === 429 || res.httpStatus >= 500) return
  if (res.httpStatus === 404) rememberNoPhoto(address)
  cache.set(at, null)
}

const queued = new Map()
let flushQueued = false

function enqueue(instance, account, address, size) {
  const at = slot(size, address)
  if (scopeUnavailable || knownNoPhoto(address)) {
    cache.set(at, null)
    return
  }
  let set = queued.get(size)
  if (!set) queued.set(size, (set = new Set()))
  set.add(address)
  inflight.set(at, true)
  if (flushQueued) return
  flushQueued = true
  queueMicrotask(() => flush(instance, account))
}

async function flush(instance, account) {
  flushQueued = false
  const jobs = [...queued]
  queued.clear()
  for (const [size, set] of jobs) {
    const list = [...set]
    try {
      const results = await fetchPhotoBatch(instance, account, list, size)
      const retry = size === 48 ? [] : list.filter((a) => results.get(a)?.httpStatus === 404)
      if (retry.length) {
        for (const [a, r] of await fetchPhotoBatch(instance, account, retry, 48)) results.set(a, r)
      }
      for (const address of list) await apply(size, address, results.get(address))
    } catch {
    } finally {
      for (const address of list) inflight.delete(slot(size, address))
      notify()
    }
  }
}

export function usePeoplePhotos(addresses, { size = 48 } = {}) {
  const { instance, accounts } = useMsal()
  const account = accounts[0] ?? null
  const accountId = account?.homeAccountId ?? null
  const accountRef = useRef(account)
  useEffect(() => {
    accountRef.current = account
  })
  const [, bump] = useState(0)

  const key = (addresses ?? [])
    .map((a) => (a || "").trim().toLowerCase())
    .filter(Boolean)
    .sort()
    .join("|")

  useEffect(() => {
    const current = accountRef.current
    if (!isMsalConfigured || !accountId || !current || !key) return
    const cb = () => bump((n) => n + 1)
    listeners.add(cb)
    for (const address of key.split("|")) {
      const at = slot(size, address)
      if (cache.has(at) || inflight.has(at)) continue
      enqueue(instance, current, address, size)
    }
    return () => listeners.delete(cb)
  }, [key, size, accountId, instance])

  const out = new Map()
  for (const address of key ? key.split("|") : []) {
    const hit = cache.get(slot(size, address))
    if (hit) out.set(address, hit)
  }
  return out
}
