// Raporun görünümü adreste durur: yenileyince kaybolmaz, Geri son seçimi geri alır, bağlantı aynı görünümü
// açar. Kişi adları adrese yazılmaz (`PRIVATE`); onlar sayfanın belleğinde kalır.
import { ERROR_KEYS, TOPIC_KEYS, type NameKey, type ReportDoc } from "./doc"
import {
  MARKS,
  NO_FILTER,
  SPEED_KEYS,
  STATUSES,
  type Filters,
  type Mark,
  type Status,
} from "./filters"
import {
  dateOf,
  periodOfDays,
  PRESETS,
  rangeOf,
  type Against,
  type Period,
  type Preset,
} from "./period"

export const PRIVATE = ["person", "agent"] as const
const NAMES: Exclude<NameKey, (typeof PRIVATE)[number]>[] = [
  "dept",
  "team",
  "service",
  "form",
  "country",
  "company",
]
const KEYED = {
  topic: TOPIC_KEYS as readonly string[],
  error: ERROR_KEYS as readonly string[],
  speed: SPEED_KEYS as readonly string[],
  weekday: ["1", "2", "3", "4", "5", "6", "7"] as readonly string[],
}
const DAY_MS = 86_400_000
// Departmanın adı ile yeri arasında sekme var; adreste okunur dursun.
const PLACE = "@"

export interface View {
  /** Sabit dönem adıyla durur: ay değişince "3 ay" yine son üç aydır. `null`: raporun açılış dönemi. */
  choice: Preset | Period | null
  prefer: Against | undefined
  filters: Filters
}

const iso = (base: string, day: number) => dateOf(base, day).toISOString().slice(0, 10)
function dayOf(doc: ReportDoc, text: string | null | undefined): number | null {
  const at = Date.parse(`${text}T00:00:00Z`)
  const day = Math.round((at - Date.parse(`${doc.base}T00:00:00Z`)) / DAY_MS)
  return Number.isInteger(day) && day >= 0 && day <= doc.today ? day : null
}

function choiceOf(doc: ReportDoc, text: string | null): View["choice"] {
  if (PRESETS.includes(text as Preset)) return text as Preset
  const [from, to] = (text ?? "").split("_").map((d) => dayOf(doc, d))
  return from != null && to != null && from <= to
    ? periodOfDays(doc.base, doc.today, from, to)
    : null
}

/** Adresten görünüm. Belgede olmayan ad ve bozuk değer sessizce düşer. */
export function readView(doc: ReportDoc, params: URLSearchParams): View {
  const filters: Filters = { ...NO_FILTER, it: params.get("it") === "1" }
  const found = (list: readonly string[], values: string[]) =>
    [...new Set(values.map((v) => list.indexOf(v)))].filter((id) => id >= 0)
  for (const key of NAMES)
    filters[key] = found(
      doc.names[key],
      params.getAll(key).map((v) => (key === "dept" ? v.replace(PLACE, "\t") : v)),
    )
  for (const key of ["topic", "error", "speed", "weekday"] as const)
    filters[key] = found(KEYED[key], params.getAll(key))
  filters.status = STATUSES.filter((s: Status) => params.getAll("status").includes(s))
  filters.mark = MARKS.filter((m: Mark) => params.getAll("mark").includes(m))
  const vs = params.get("vs")
  return {
    choice: choiceOf(doc, params.get("p")),
    prefer: vs === "year" || vs === "previous" ? vs : (dayOf(doc, vs) ?? undefined),
    filters,
  }
}

const OURS = ["p", "vs", "it", "status", "mark", ...NAMES, ...Object.keys(KEYED)]

/** Adres raporun görünümünü söylüyor mu. */
export const isNarrowed = (params: URLSearchParams) => OURS.some((key) => params.has(key))

/** Görünümü adrese yazar; başka parametrelere (sekme) dokunmaz. */
export function writeView(doc: ReportDoc, params: URLSearchParams, view: View): URLSearchParams {
  const out = new URLSearchParams(params)
  for (const key of OURS) out.delete(key)
  const { choice, prefer, filters } = view
  if (typeof choice === "string") out.set("p", choice)
  else if (choice) {
    const { from, to } = rangeOf(doc.base, doc.today, choice)
    out.set("p", `${iso(doc.base, from)}_${iso(doc.base, to)}`)
  }
  if (prefer !== undefined)
    out.set("vs", typeof prefer === "number" ? iso(doc.base, prefer) : prefer)
  for (const key of NAMES)
    for (const id of filters[key]) out.append(key, doc.names[key][id].replace("\t", PLACE))
  for (const key of ["topic", "error", "speed", "weekday"] as const)
    for (const id of filters[key]) out.append(key, KEYED[key][id])
  for (const s of filters.status) out.append("status", s)
  for (const m of filters.mark) out.append("mark", m)
  if (filters.it) out.set("it", "1")
  return out
}

const byId = (filters: Filters): Filters =>
  Object.fromEntries(
    Object.entries(filters).map(([k, v]) => [k, Array.isArray(v) ? [...v].sort() : v]),
  ) as unknown as Filters

/** Görünümün tek biçimli yazılışı: seçim sırası değişse de aynı görünüm aynı metindir. */
export function queryOf(doc: ReportDoc, view: View, opening: Preset): string {
  const whole = { ...view, choice: view.choice ?? opening, filters: byId(view.filters) }
  return writeView(doc, new URLSearchParams(), whole).toString()
}
