
const SLOW_MS = 10_000

let late = 0
const listeners = new Set<() => void>()

function bump(by: number) {
  late = Math.max(0, late + by)
  for (const fn of listeners) fn()
}

export function slowCount(): number {
  return late
}

export function subscribeSlow(fn: () => void): () => void {
  listeners.add(fn)
  return () => {
    listeners.delete(fn)
  }
}

export async function watchSlow<T>(work: Promise<T>, ms = SLOW_MS): Promise<T> {
  let counted = false
  const timer = setTimeout(() => {
    counted = true
    bump(1)
  }, ms)
  try {
    return await work
  } finally {
    clearTimeout(timer)
    if (counted) bump(-1)
  }
}
