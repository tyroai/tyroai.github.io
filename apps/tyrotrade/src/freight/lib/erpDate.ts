const ISTANBUL_OFFSET_MS = 3 * 60 * 60 * 1000

const DAY = /^\d{4}-\d{2}-\d{2}$/

function instant(v: string): number {
  const zoned = /[zZ]$|[+-]\d{2}:?\d{2}$/.test(v) ? v : `${v}Z`
  return Date.parse(zoned)
}

export function erpDay(v: unknown): string | null {
  if (!v || typeof v !== "string") return null
  if (DAY.test(v)) return v
  const t = instant(v)
  if (Number.isNaN(t)) return null
  return new Date(t + ISTANBUL_OFFSET_MS).toISOString().slice(0, 10)
}

export function withErpDay(raw: unknown, day: string): string | null {
  if (!day) return null
  if (typeof raw !== "string" || raw.length <= 10 || raw[10] !== "T") return day
  const t = instant(raw)
  if (Number.isNaN(t)) return day
  const time = new Date(t + ISTANBUL_OFFSET_MS).toISOString().slice(10)
  const out = Date.parse(`${day}${time}`) - ISTANBUL_OFFSET_MS
  return new Date(out).toISOString().replace(/\.000Z$/, "Z")
}
