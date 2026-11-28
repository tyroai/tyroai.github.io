import { getNumberFormat } from "@/lib/intl-cache"

type T = (key: string, vars?: Record<string, unknown>) => string

export interface SummaryStats {
  meetings: number
  meetingMinutes: number
  focusMinutes: number
  tasksDue: number
  tasksLate: number
}

interface Row {
  kind: string
  holiday?: { key: string; eve?: boolean } | null
  event?: { showAs?: string }
  clock?: string | null
  pending?: boolean
  person?: { id?: string; people?: string[] }
}

interface Section {
  key: string
  rows: readonly Row[]
}

export type SummaryId =
  "meetings" | "tasks" | "focus" | "myLeave" | "team" | "celebrations" | "holidays"

export interface SummaryTile {
  id: SummaryId
  /** Sıralama ölçüsü: karonun saydığı adet (odakta saat). */
  weight: number
  /** Kalın sayı ("11", "3 sa 30 dk") ve kısa etiket ("toplantı · 8,5 sa"). */
  value: string
  label: string
  /** Görevde gecikmiş sayısı (etiketin sonunda kırmızı); yoksa boş. */
  late: string
  /** Gün karoları için ilk gün: basınca o güne gidilir. */
  firstKey: string | null
}

/**
 * Hafta (ya da ay) özetinin karoları: toplantı, görev, odak, kendi iznin, ekipten izinde olanlar,
 * kutlama, resmî tatil. Sıfır olan yazılmaz; en dolu önce. `sections`: dönemin günleri
 * (`allSections`), `loadText`: süre metni ("3 sa 30 dk").
 */
export function planSummary(
  stats: SummaryStats,
  sections: readonly Section[],
  t: T,
  locale: string,
  loadText: (minutes: number) => string,
): SummaryTile[] {
  const nf = (n: number) => getNumberFormat(locale, { maximumFractionDigits: 1 }).format(n)
  const team = new Map<string, string>()
  const celebrations = new Map<string, string>()
  const holidays = new Map<string, string>()
  const myLeave = new Set<string>()
  for (const s of sections) {
    for (const r of s.rows) {
      if (r.kind === "teamLeave") {
        const who = r.person?.people?.[0] ?? r.person?.id ?? ""
        if (!team.has(who)) team.set(who, s.key)
      } else if (r.kind === "celebration") {
        const id = r.person?.id ?? ""
        if (!celebrations.has(id)) celebrations.set(id, s.key)
      } else if (r.holiday) {
        // Arife yarım gün: tatil sayılmaz.
        if (!r.holiday.eve && !holidays.has(r.holiday.key)) holidays.set(r.holiday.key, s.key)
      } else if (
        (r.kind === "allDay" && r.event?.showAs === "oof") ||
        (r.kind === "myLeave" && !r.clock && !r.pending)
      ) {
        myLeave.add(s.key)
      }
    }
  }
  const first = (keys: Iterable<string>) => [...keys].sort()[0] ?? null
  const tile = (
    id: SummaryId,
    weight: number,
    value: string,
    label: string,
    firstKey: string | null = null,
    late = "",
  ): SummaryTile => ({ id, weight, value, label, late, firstKey })

  const tiles: SummaryTile[] = []
  if (stats.meetings)
    tiles.push(
      tile(
        "meetings",
        stats.meetings,
        nf(stats.meetings),
        t("plan.sum.meetings", { hours: nf(Math.round(stats.meetingMinutes / 6) / 10) }),
      ),
    )
  if (stats.tasksDue || stats.tasksLate)
    tiles.push(
      stats.tasksDue
        ? tile(
            "tasks",
            stats.tasksDue + stats.tasksLate,
            nf(stats.tasksDue),
            t("plan.sum.tasks"),
            null,
            stats.tasksLate ? t("plan.stats.late", { n: nf(stats.tasksLate) }) : "",
          )
        : tile("tasks", stats.tasksLate, nf(stats.tasksLate), t("plan.sum.late")),
    )
  if (stats.focusMinutes)
    tiles.push(
      tile("focus", stats.focusMinutes / 60, loadText(stats.focusMinutes), t("plan.sum.focus")),
    )
  if (myLeave.size)
    tiles.push(
      tile("myLeave", myLeave.size, nf(myLeave.size), t("plan.sum.myLeave"), first(myLeave)),
    )
  if (team.size)
    tiles.push(tile("team", team.size, nf(team.size), t("plan.sum.team"), first(team.values())))
  if (celebrations.size)
    tiles.push(
      tile(
        "celebrations",
        celebrations.size,
        nf(celebrations.size),
        t("plan.sum.celebrations"),
        first(celebrations.values()),
      ),
    )
  if (holidays.size)
    tiles.push(
      tile(
        "holidays",
        holidays.size,
        nf(holidays.size),
        t("plan.sum.holidays"),
        first(holidays.values()),
      ),
    )
  // Sıralama kararlı: eşit doluluktakiler yukarıdaki sırada kalır.
  return tiles.sort((a, b) => b.weight - a.weight)
}
