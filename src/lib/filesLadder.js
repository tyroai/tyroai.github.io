import { onSessionClear } from "@/lib/sessionCache"

const READY = "ready"

const store = new Map()
let epoch = 0

const EMPTY = Object.freeze({})

export function capsFor(domain, accountKey) {
  return store.get(`${domain}::${accountKey}`) ?? EMPTY
}

export function resetCaps(domain) {
  epoch += 1
  if (!domain) {
    store.clear()
    return
  }
  for (const k of [...store.keys()]) if (k.startsWith(`${domain}::`)) store.delete(k)
}
onSessionClear(resetCaps)

export function capsStoreSize() {
  return store.size
}

function persist(domain, accountKey, patch, startedAt) {
  if (startedAt !== epoch) return
  const k = `${domain}::${accountKey}`
  store.set(k, Object.freeze({ ...(store.get(k) ?? {}), ...patch }))
}

export async function runLadder({
  domain,
  accountKey,
  call,
  build,
  send,
  trials,
  log = defaultLog,
}) {
  const startedAt = epoch
  const caps = capsFor(domain, accountKey)
  const req = build(caps)
  const res = await send(req)
  if (res.status === READY || res.httpStatus !== 400) return { res, req, caps, stepped: null }

  const code = res.code || "?"
  const list = trials(req, caps) ?? []
  for (const t of list) {
    const trialCaps = { ...caps, ...t.patch }
    const trialReq = build(trialCaps)
    const r = await send(trialReq)
    if (r.status === READY) {
      persist(domain, accountKey, t.patch, startedAt)
      log(`[files] ${call} HTTP 400 · ${code} — ${t.label ?? `${t.cap} kapatıldı`}`)
      return { res: r, req: trialReq, caps: trialCaps, stepped: [t.cap] }
    }
    if (r.httpStatus !== 400) return { res: r, req: trialReq, caps, stepped: null }
  }

  const offs = list.filter((t) => !t.variant)
  if (offs.length > 1) {
    const patch = Object.assign({}, ...offs.map((t) => t.patch))
    const allCaps = { ...caps, ...patch }
    const allReq = build(allCaps)
    const r = await send(allReq)
    if (r.status === READY) {
      persist(domain, accountKey, patch, startedAt)
      const dropped = offs.map((t) => t.cap)
      log(`[files] ${call} HTTP 400 · ${code} — ${dropped.join(" + ")} kapatıldı`)
      return { res: r, req: allReq, caps: allCaps, stepped: dropped }
    }
    if (r.httpStatus !== 400) return { res: r, req: allReq, caps, stepped: null }
  }

  log(`[files] ${call} HTTP 400 · ${code} — sorgu reddedildi; hiçbir yetenek kapatılmadı`)
  return {
    res: {
      status: "error",
      httpStatus: 400,
      code: res.code ?? "",
      error: res.error ?? "",
      detail: res.detail,
      call,
      rejected: true,
    },
    req,
    caps,
    stepped: null,
  }
}

function defaultLog(line) {
  console.warn(line)
}
