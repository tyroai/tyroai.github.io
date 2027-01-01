export const POLL_MS = 800
export const SETTLE_MS = 400

export function waitBeforeStart(steps, all, last) {
  const shown = new Set(steps.map((s) => s.id))
  const needed = all.filter((s, i) => i === 0 || s.await)
  if (!needed.every((s) => shown.has(s.id))) return POLL_MS
  return steps.length === last ? 0 : SETTLE_MS
}
