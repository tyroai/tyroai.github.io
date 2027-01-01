export const MIN_SPAN = 4

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))

export function selectRange(a, b, n) {
  if (a == null || b == null || n < MIN_SPAN) return null
  const from = clamp(Math.min(a, b), 0, n - 1)
  const to = clamp(Math.max(a, b), 0, n - 1)
  return to - from + 1 < MIN_SPAN ? null : { from, to }
}

export function zoomRange(range, n, anchor, factor) {
  const cur = range ?? { from: 0, to: n - 1 }
  const span = cur.to - cur.from + 1
  const next = clamp(Math.round(span * factor), Math.min(MIN_SPAN, n), n)
  if (next >= n) return null
  if (next === span) return cur
  const pivot = cur.from + clamp(anchor, 0, 1) * (span - 1)
  const from = clamp(Math.round(pivot - clamp(anchor, 0, 1) * (next - 1)), 0, n - next)
  return { from, to: from + next - 1 }
}
