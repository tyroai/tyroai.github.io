import { newRecordKeys, recordKey } from "@/lib/selfServiceModel"

export const WATCH_AT_MS = [45_000, 120_000, 240_000, 480_000]

export function watchDelay(step) {
  if (!Number.isInteger(step) || step < 0 || step >= WATCH_AT_MS.length) return null
  return WATCH_AT_MS[step] - (step ? WATCH_AT_MS[step - 1] : 0)
}

const time = (r) => r.date?.getTime?.() ?? 0

export function arrivals(baseline, next, kind) {
  const keys = newRecordKeys(baseline, next)
  if (!keys.size) return { keys, first: null }
  const found = ["leaves", "expenses", "advances"]
    .flatMap((part) => next?.[part] ?? [])
    .filter((r) => r.kind === kind && keys.has(recordKey(r)))
    .sort((a, b) => time(b) - time(a))
  return { keys, first: found[0] ?? null }
}
