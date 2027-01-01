
const OUTCOME = Object.freeze({
  200000000: "pending",
  200000001: "completed",
  200000002: "canceled",
  200000003: "stopped",
  200000004: "stopped",
})

export function recIdOf(id) {
  const hex = String(id ?? "")
    .replace(/-/g, "")
    .slice(16)
  if (!/^[0-9a-f]{16}$/i.test(hex)) return null
  let n = 0n
  for (let i = 14; i >= 0; i -= 2) n = (n << 8n) | BigInt(Number.parseInt(hex.slice(i, i + 2), 16))
  return n > 0n && n <= BigInt(Number.MAX_SAFE_INTEGER) ? Number(n) : null
}

export function flowOutcomes(rows) {
  const best = new Map()
  for (const r of rows ?? []) {
    const rec = Number(r.recId)
    const nr = Number(r.instance) || 0
    const outcome = OUTCOME[r.state]
    if (!rec || !outcome) continue
    const prev = best.get(rec)
    if (!prev || nr > prev.nr) best.set(rec, { nr, outcome })
  }
  return new Map([...best].map(([rec, v]) => [rec, v.outcome]))
}
