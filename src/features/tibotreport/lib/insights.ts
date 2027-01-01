import { ERROR_KEYS, FLAG, type ReportDoc } from "./doc"
import type { Dimension, Where } from "./filters"
import type { Range } from "./period"
import { OLD_DAYS, change, rank, type Metric } from "./stats"

/**
 * Sayfada basılan şey: bir kalem, bir ölçü ya da adı verilmiş bir küme. `where` basılan sayının öteki
 * koşulları, `range` dönemden başka bir aralıksa o, `by` aralık açılışa değil kapanışa bakıyorsa: açılan
 * ayrıntı basılan sayının ta kendisidir.
 */
export type Pick = { where?: Where; range?: Range; by?: "done" } & (
  | { kind: Dimension; id: number }
  | { kind: "metric"; id: Metric }
  | { kind: "set"; id: string; label: string }
  /** En'ler kutusunun tam listesi (`boxes.ts` anahtarı). */
  | { kind: "list"; id: string; label: string }
)
export const whereOf = (pick: Pick): Where =>
  pick.kind === "metric" || pick.kind === "set" || pick.kind === "list"
    ? (pick.where ?? {})
    : { ...pick.where, [pick.kind]: pick.id }
/** Şu an açık olanlar dönemden bağımsızdır. */
export const isWaiting = (pick: Pick) => pick.where?.status === "open"

export type FigureKey = Exclude<Metric, "demand">
export interface Figure {
  key: FigureKey
  now: number | null
  before: number | null
  tone: "good" | "watch" | "calm"
}

// Söylemeye değer değişim: altı dalgalanma sayılır ve renk almaz. Memnuniyet dışında az olan iyi.
const FIGURES: { key: FigureKey; relative?: number; points?: number; more?: boolean }[] = [
  { key: "speed", relative: 0.2 },
  { key: "slow", points: 0.015 },
  { key: "backlog", relative: 0.1 },
  { key: "handed", points: 0.03 },
  { key: "reopened", points: 0.01 },
  { key: "happy", points: 0.01, more: true },
]

/** Altı sabit ölçü, sırası değişmez: yönetici her açışta aynı yerde aynı soruyu bulur. */
export function figuresOf(
  now: Record<FigureKey, number | null>,
  before: Record<FigureKey, number | null> | null,
): Figure[] {
  return FIGURES.map(({ key, relative, points = 0, more }) => {
    const a = now[key]
    const b = before?.[key] ?? null
    const diff = a == null || b == null ? null : relative ? change(a, b) : a - b
    const worth = diff != null && Math.abs(diff) >= (relative ?? points)
    return {
      key,
      now: a,
      before: b,
      tone: !worth ? "calm" : diff > 0 === !!more ? "good" : "watch",
    }
  })
}

export interface Progress {
  key: "crew" | (typeof ERROR_KEYS)[number]
  now: number
  before: number
}

/** Müdürlerin izlediği başlıklar: eğitim alan ekip ve beş ERP hata türü, önce → şimdi. */
export function progressOf(doc: ReportDoc, rows: number[], previous: number[] | null): Progress[] {
  if (!previous) return []
  const crew = new Set(doc.crew)
  const inCrew = (i: number) => crew.has(doc.cols.person[i])
  const list: Progress[] = [
    { key: "crew", now: rows.filter(inCrew).length, before: previous.filter(inCrew).length },
    ...ERROR_KEYS.map((key, bit) => {
      const hit = (i: number) => (doc.cols.errors[i] >> bit) & 1
      return { key, now: rows.filter(hit).length, before: previous.filter(hit).length }
    }),
  ]
  return list.filter((p) => p.before > 0).sort((a, b) => b.before - a.before)
}

export interface Backlog {
  open: number
  /** Yaşa göre: bir haftaya kadar · bir aya kadar · daha eski. */
  ages: [number, number, number]
  old: number
  teams: { id: number; open: number; old: number }[]
}

/** Şu an açık duran iş; seçili dönemden bağımsız. */
export function backlogOf(doc: ReportDoc, rows: number[]): Backlog {
  const { cols, today } = doc
  const open = rows.filter((i) => cols.flags[i] & FLAG.open)
  const older = (list: number[], days: number) =>
    list.filter((i) => today - cols.day[i] > days).length
  const old = older(open, OLD_DAYS)
  const week = older(open, 7)
  const teams = rank(doc, open, null, "team")
    .map((t) => ({
      id: t.id,
      open: t.count,
      old: older(
        open.filter((i) => cols.team[i] === t.id),
        OLD_DAYS,
      ),
    }))
    .sort((a, b) => b.old - a.old || b.open - a.open)
  return { open: open.length, ages: [open.length - week, week - old, old], old, teams }
}
