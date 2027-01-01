export interface TextPart {
  text: string
  mark?: boolean
}

export const lowerFirst = (s: string, locale: string): string =>
  s ? s.charAt(0).toLocaleLowerCase(locale) + s.slice(1) : s

const VALUE = /([−-]?\p{Nd}+°|\p{Nd}{1,2}[.:٫]\p{Nd}{2}(?:\s?(?:AM|PM|am|pm|ص|م))?)/gu

export function markValues(text: string): TextPart[] {
  const out: TextPart[] = []
  let last = 0
  for (const m of text.matchAll(VALUE)) {
    const at = m.index ?? 0
    if (at > last) out.push({ text: text.slice(last, at) })
    out.push({ text: m[0], mark: true })
    last = at + m[0].length
  }
  if (last < text.length) out.push({ text: text.slice(last) })
  return out
}

export function skyOf(
  current: { kind?: string; night?: boolean } | null | undefined,
): "night" | "sun" | null {
  if (!current?.kind) return null
  if (current.night) return "night"
  if (current.kind === "clear" || current.kind === "partly") return "sun"
  return null
}

export function initialsOf(name: string | null | undefined, locale: string): string {
  const words = String(name ?? "")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
  if (!words.length) return ""
  const first = words[0][0] ?? ""
  const last = words.length > 1 ? (words[words.length - 1][0] ?? "") : ""
  return (first + last).toLocaleUpperCase(locale)
}

export function splitMinor(value: string): [string, string] {
  const deg = value.match(/^(.*?)(°)$/)
  if (deg) return [deg[1], deg[2]]
  const time = value.match(/^(\p{Nd}{1,2})([.:٫]\p{Nd}{2}.*)$/u)
  if (time) return [time[1], time[2]]
  return [value, ""]
}

export type WeatherTip =
  | "thunder"
  | "rain"
  | "snow"
  | "rainEnds"
  | "snowEnds"
  | "wind"
  | "freeze"
  | "cold"
  | "heat"
  | "fog"
  | "clearing"
  | "fair"
  | "fairNight"

export function weatherTip(
  w: { id: string; what?: string; night?: boolean } | null,
): WeatherTip | null {
  if (!w) return null
  switch (w.id) {
    case "thunder":
      return "thunder"
    case "soon":
    case "long":
      return w.what === "snow" ? "snow" : "rain"
    case "until":
      return w.what === "snow" ? "snowEnds" : "rainEnds"
    case "wind":
    case "freeze":
    case "heat":
    case "fog":
    case "clearing":
      return w.id
    case "drop":
    case "cold":
      return "cold"
    case "fair":
      return w.night ? "fairNight" : "fair"
    default:
      return null
  }
}

const SHORT: Record<string, [RegExp, string][]> = {
  tr: [
    [/\bortalama(nın|sının|sı|ya)?(?=\s)/gu, "ort."],
    [/(\p{Nd}+(?:,\p{Nd}+)?) saat(?!\p{L})/gu, "$1s"],
  ],
}

export function shortenParts(parts: readonly TextPart[], locale: string): TextPart[] {
  const rules = SHORT[String(locale).slice(0, 2)]
  if (!rules) return [...parts]
  return parts.map((p) => ({
    ...p,
    text: rules.reduce((s, [re, to]) => s.replace(re, to), p.text),
  }))
}
