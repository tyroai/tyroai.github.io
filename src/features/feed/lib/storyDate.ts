import { getDateTimeFormat } from "@/lib/intl-cache"

export interface DatedStory {
  kind: string
  month?: number | null
  day?: number | null
  inDays?: number | null
}

type Translate = (key: string, vars?: Record<string, unknown>) => string

export function storyDay(s: DatedStory, now: Date): Date | null {
  if (s.kind === "joiner" || !s.month || !s.day) return null
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const when = new Date(today.getFullYear(), s.month - 1, s.day)
  return when >= today ? when : new Date(today.getFullYear() + 1, s.month - 1, s.day)
}

export function storyDateLine(
  t: Translate,
  locale: string,
  s: DatedStory,
  now: Date = new Date(),
): string | null {
  const when = storyDay(s, now)
  if (!when) return null
  const date = getDateTimeFormat(locale, { day: "numeric", month: "long", weekday: "long" }).format(
    when,
  )
  if (s.kind !== "anniversary" || s.inDays == null) return date
  const left =
    s.inDays === 0
      ? t("feed.cel.today")
      : s.inDays === 1
        ? t("feed.cel.tomorrow")
        : t("feed.cel.inDays", { count: s.inDays })
  return `${date} · ${left}`
}
