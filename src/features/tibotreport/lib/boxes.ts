// En'ler sekmesinin kutuları: her biri tek bir sıralama. Kutunun koşulu basılan satıra da taşınır,
// açılan ayrıntı yazan sayının kendisidir.
import { isTeamed } from "./advice"
import type { ReportDoc } from "./doc"
import { matching, type Dimension, type Where } from "./filters"
import type { Pick } from "./insights"
import type { Range } from "./period"
import { groupBy, rank, RANKABLE, statOf, type Ranked } from "./stats"

export const BOX_GROUPS = ["people", "places", "work", "teams"] as const
export interface Box {
  key: string
  group: (typeof BOX_GROUPS)[number]
  kind: Dimension
  where?: Where
  /** Açılışa değil kapanışa göre sayılır. */
  by?: "done"
  /** `rise`: karşılaştırmaya göre artış · `fast`: tipik çözüm süresi, kısadan uzuna. */
  order?: "rise" | "fast"
  /** Kutunun rengi, yan yana ve alt alta duranlar ayrı. Turuncu yalnız dikkat isteyende, yeşil iyide. */
  hue: "blue" | "violet" | "pink" | "cyan" | "watch" | "good"
}

const OPEN: Where = { status: "open" }
/** Her grupta üçün katı kadar kutu: üçlü ızgarada boş yer kalmaz. */
export const BOXES: Box[] = [
  { key: "took", group: "people", hue: "blue", kind: "agent" },
  { key: "closed", group: "people", hue: "violet", kind: "agent", by: "done" },
  { key: "opened", group: "people", hue: "pink", kind: "person" },
  { key: "fast", group: "people", hue: "good", kind: "agent", order: "fast" },
  { key: "waiting", group: "people", hue: "watch", kind: "agent", where: OPEN },
  { key: "again", group: "people", hue: "cyan", kind: "person", where: { mark: "repeat" } },
  { key: "dept", group: "places", hue: "violet", kind: "dept" },
  { key: "company", group: "places", hue: "pink", kind: "company" },
  { key: "country", group: "places", hue: "blue", kind: "country" },
  { key: "rise", group: "places", hue: "cyan", kind: "dept", order: "rise" },
  { key: "deptOpen", group: "places", hue: "watch", kind: "dept", where: OPEN },
  { key: "deptAgain", group: "places", hue: "violet", kind: "dept", where: { mark: "repeat" } },
  { key: "topic", group: "work", hue: "blue", kind: "topic" },
  { key: "service", group: "work", hue: "cyan", kind: "service" },
  { key: "form", group: "work", hue: "violet", kind: "form" },
  { key: "error", group: "work", hue: "pink", kind: "error" },
  { key: "handed", group: "work", hue: "blue", kind: "service", where: { mark: "handed" } },
  { key: "reopened", group: "work", hue: "watch", kind: "service", where: { mark: "reopened" } },
  { key: "team", group: "teams", hue: "cyan", kind: "team" },
  { key: "teamClosed", group: "teams", hue: "violet", kind: "team", by: "done" },
  { key: "teamOpen", group: "teams", hue: "watch", kind: "team", where: OPEN },
]
export const boxOf = (key: string) => BOXES.find((b) => b.key === key)!

export interface BoxItem extends Ranked {
  /** Sıralamanın ölçüsü: adet, artış ya da saat. */
  value: number
}
interface Source {
  all: number[]
  rows: number[]
  previous: number[] | null
  range: Range
  comparison: Range | null
  hiddenDept: (id: number) => boolean
}

function skipOf(doc: ReportDoc, kind: Dimension, hiddenDept: Source["hiddenDept"]) {
  // Departmanı girilmemiş kişiler bir departman değil: sıralamada yeri yok.
  if (kind === "dept") return (id: number) => hiddenDept(id) || !isTeamed(doc, id)
  if (kind === "topic" || kind === "error") return () => false
  return (id: number) => !doc.names[kind][id]
}

export function boxData(doc: ReportDoc, from: Source, box: Box): BoxItem[] {
  const fits = matching(doc, box.where ?? {})
  const { done } = doc.cols
  const closedIn = (r: Range) => from.all.filter((i) => done[i] >= r.from && done[i] <= r.to)
  const open = box.where?.status === "open"
  const now = (open ? from.all : box.by ? closedIn(from.range) : from.rows).filter(fits)
  const old = open
    ? null
    : ((box.by ? from.comparison && closedIn(from.comparison) : from.previous)?.filter(fits) ??
      null)
  const skip = skipOf(doc, box.kind, from.hiddenDept)
  const ranked = rank(doc, now, old, box.kind, skip)
  return ordered(doc, now, ranked, box)
}

function ordered(doc: ReportDoc, rows: number[], ranked: Ranked[], box: Box): BoxItem[] {
  if (box.order === "rise")
    return ranked
      .filter((r) => r.before != null && r.count > r.before)
      .map((r) => ({ ...r, value: r.count - r.before! }))
      .sort((a, b) => b.value - a.value)
  if (box.order !== "fast" || box.kind === "error")
    return ranked.map((r) => ({ ...r, value: r.count }))
  const groups = groupBy(doc, rows, box.kind)
  return ranked
    .filter((r) => r.count >= RANKABLE)
    .flatMap((r) => {
      const value = statOf(doc, groups.get(r.id)!).hours
      return value == null ? [] : [{ ...r, value }]
    })
    .sort((a, b) => a.value - b.value)
}

/** Kutunun satırına basınca açılan. */
export const pickOf = ({ kind, where, by }: Box, id: number) => ({ kind, id, where, by }) as Pick
