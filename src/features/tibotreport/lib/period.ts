// Dönem ya takvim ayları (kaç ay, son ay) ya da gün aralığı. Karşılaştırma aynı uzunlukta: varsa geçen
// yılın aynı günleri, yoksa hemen önceki dönem, o da yoksa yok. Süren ay iki tarafta aynı günde kesilir.

const DAY = 86_400_000

export interface Range {
  from: number
  to: number
}
export interface Months {
  span: number
  /** Son ayın sırası (0 = belgenin ilk ayı). */
  end: number
}
export type Period = Months | Range
export type Kind = "year" | "previous"
export interface Comparison extends Range {
  kind: Kind | "custom"
}
/** Okuyanın seçtiği karşılaştırma: hazır tür ya da başlangıç günü. */
export type Against = Kind | number
/** Sabit düğmeler, sırasıyla: bu ay, geçen ay, son 3, 6 ve 12 ay (süren ay dahil). */
export const PRESETS = ["month", "last", "m3", "m6", "m12"] as const
export type Preset = (typeof PRESETS)[number]
const SPANS = { month: 1, last: 1, m3: 3, m6: 6, m12: 12 }

export const isDays = (p: Period): p is Range => "from" in p
const parts = (base: string, day: number) => new Date(Date.parse(`${base}T00:00:00Z`) + day * DAY)

/** Belge gününün tarihi (UTC gece yarısı). */
export const dateOf = parts

/** Günün ay sırası. */
export function monthOf(base: string, day: number): number {
  const a = parts(base, 0)
  const b = parts(base, day)
  return (b.getUTCFullYear() - a.getUTCFullYear()) * 12 + b.getUTCMonth() - a.getUTCMonth()
}

/** Ayın ilk günü (belge günü). Ayın ortasında başlayan belge yok: `base` hep ayın 1'i. */
export function monthStart(base: string, month: number): number {
  const a = parts(base, 0)
  return Math.round((Date.UTC(a.getUTCFullYear(), a.getUTCMonth() + month, 1) - a.getTime()) / DAY)
}

export const monthDate = (base: string, month: number) => parts(base, monthStart(base, month))

export function presetPeriod(base: string, today: number, preset: Preset): Months {
  const now = monthOf(base, today)
  return { span: SPANS[preset], end: Math.max(0, preset === "last" ? now - 1 : now) }
}

/** Rapor bu ayla açılır; ayın ilk talebi gelene kadar geçen ayla. */
export function openingPreset(_base: string, _today: number, _days: ArrayLike<number>): Preset {
  return "m3"
}

/** Dönem sabit düğmelerden birine denk mi (ör. çubuktan seçilen ay = "Geçen ay"). */
export function presetOf(base: string, today: number, p: Period): Preset | null {
  if (isDays(p)) return null
  return (
    PRESETS.find((key) => {
      const q = presetPeriod(base, today, key)
      return q.span === p.span && q.end === p.end
    }) ?? null
  )
}

/** Seçilen gün aralığı; tam ayları kapsıyorsa ay dönemi (karşılaştırma ve adı ona göre olur). */
export function periodOfDays(base: string, today: number, from: number, to: number): Period {
  const a = monthOf(base, from)
  const b = monthOf(base, to)
  const whole = to === Math.min(today, monthStart(base, b + 1) - 1)
  return from === monthStart(base, a) && whole ? { span: b - a + 1, end: b } : { from, to }
}

export function rangeOf(base: string, today: number, p: Period): Range {
  if (isDays(p)) return { from: p.from, to: Math.min(today, p.to) }
  const from = monthStart(base, Math.max(0, p.end - p.span + 1))
  return { from, to: Math.min(today, monthStart(base, p.end + 1) - 1) }
}

/** Dönemin ay cinsinden uzunluğu ("ayda n" hesabı); bir aydan kısa aralık bir ay sayılır. */
export const monthsIn = (p: Period) =>
  isDays(p) ? Math.max(1, (p.to - p.from + 1) / 30.4) : Math.min(p.span, p.end + 1)

function comparisonOfDays(base: string, p: Range, prefer?: Kind): Comparison | null {
  const lastYear = (day: number) => {
    const d = parts(base, day)
    return Math.round(
      (Date.UTC(d.getUTCFullYear() - 1, d.getUTCMonth(), d.getUTCDate()) - Date.parse(base)) / DAY,
    )
  }
  const from = lastYear(p.from)
  const length = p.to - p.from + 1
  const year: Comparison | null = from >= 0 ? { kind: "year", from, to: lastYear(p.to) } : null
  const previous: Comparison | null =
    p.from >= length ? { kind: "previous", from: p.from - length, to: p.from - 1 } : null
  return prefer === "previous" ? (previous ?? year) : (year ?? previous)
}

/**
 * Seçilen günden başlayan, dönemle aynı uzunlukta aralık; veriye sığmazsa `null`. Ay dönemi ayın 1'inden
 * başlatılırsa tam aylar alınır (30 ve 31 günlük aylar da yan yana gelir). Süren ay aynı günde kesilir.
 */
export function comparisonFrom(
  base: string,
  today: number,
  p: Period,
  start: number,
): Comparison | null {
  const { from, to } = rangeOf(base, today, p)
  const month = monthOf(base, start)
  if (!isDays(p) && start === monthStart(base, month) && p.span <= p.end + 1) {
    const end = month + p.span - 1
    const last = monthStart(base, end + 1) - 1
    const cut = to < monthStart(base, p.end + 1) - 1
    const until = cut ? Math.min(last, monthStart(base, end) + to - monthStart(base, p.end)) : last
    if (until <= today) return { kind: "custom", from: start, to: until }
  }
  const until = start + to - from
  return start >= 0 && until <= today ? { kind: "custom", from: start, to: until } : null
}

/** `prefer`: okuyanın seçtiği karşılaştırma; o yoksa öbürü (ekranda hangisi olduğu yazar). */
export function comparisonOf(
  base: string,
  today: number,
  p: Period,
  prefer?: Against,
): Comparison | null {
  if (typeof prefer === "number")
    return comparisonFrom(base, today, p, prefer) ?? comparisonOf(base, today, p)
  const { from, to } = rangeOf(base, today, p)
  if (isDays(p)) return comparisonOfDays(base, { from, to }, prefer)
  const into = to - monthStart(base, p.end)
  const cut = to < monthStart(base, p.end + 1) - 1
  const shifts = [["year", 12] as const, ["previous", p.span] as const]
  if (prefer === "previous") shifts.reverse()
  for (const [kind, shift] of shifts) {
    const end = p.end - shift
    const first = end - p.span + 1
    if (first < 0) continue
    const last = monthStart(base, end + 1) - 1
    return {
      kind,
      from: monthStart(base, first),
      to: cut ? Math.min(last, monthStart(base, end) + into) : last,
    }
  }
  return null
}

/** Ay takvimi: haftalar, ay dışı hücre `null`. `firstDay`: haftanın ilk günü (0 = pazar). */
export function monthWeeks(base: string, month: number, firstDay: number): (number | null)[][] {
  const from = monthStart(base, month)
  const count = monthStart(base, month + 1) - from
  const lead = (parts(base, from).getUTCDay() - firstDay + 7) % 7
  const cells = Array.from({ length: Math.ceil((lead + count) / 7) * 7 }, (_, i) =>
    i < lead || i >= lead + count ? null : from + i - lead,
  )
  return Array.from({ length: cells.length / 7 }, (_, w) => cells.slice(w * 7, w * 7 + 7))
}
