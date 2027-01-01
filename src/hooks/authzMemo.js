import { onSessionClear } from "@/lib/sessionCache"

export const AUTHZ_MEMO = Object.freeze({
  admin: 5 * 60_000,
  mine: 10 * 60_000,
  count: 60_000,
  rowFail: 90_000,
})

const memo = new Map()

export function recall(name, key, ms) {
  const m = memo.get(name)
  return m && m.key === key && Date.now() - m.at < ms ? m.value : undefined
}

export function remember(name, key, value) {
  memo.set(name, { key, at: Date.now(), value })
}

export function forget(name) {
  memo.delete(name)
}

onSessionClear(function clearAuthzMemo() {
  memo.clear()
})
