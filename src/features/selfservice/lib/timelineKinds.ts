/**
 * Ekibim çizelgesinin tür süzgeci (saf). Türler göstergedekilerle birebir: her çubuk tek türe
 * girer, sırası çubuğun çizimiyle aynı (`timelineParts` › `Bar`: saatlik, incelemede, izin, çalışıyor).
 * Boş seçim = süzgeç yok, hepsi görünür.
 */
export type SegmentKind = "absence" | "pending" | "working" | "partial"
export type OccasionKind = "birthday" | "anniversary"
export type TimelineKind = SegmentKind | OccasionKind

/** Ekrandaki sıra: göstergede ve telefonun filtresinde aynı. */
export const TIMELINE_KINDS: readonly TimelineKind[] = [
  "absence",
  "pending",
  "working",
  "partial",
  "birthday",
  "anniversary",
]

interface Segment {
  record: { statusKind?: string | null }
  absence?: boolean
  partial?: boolean
}

export function segmentKind({ record, absence, partial }: Segment): SegmentKind {
  if (partial) return "partial"
  if (record.statusKind === "pending") return "pending"
  return absence ? "absence" : "working"
}

const shows = (picked: readonly TimelineKind[], kind: TimelineKind) =>
  picked.length === 0 || picked.includes(kind)

export function pickSegments<T extends Segment>(segments: T[], picked: readonly TimelineKind[]) {
  return picked.length ? segments.filter((s) => shows(picked, segmentKind(s))) : segments
}

export function pickOccasions<T extends { kind: OccasionKind }>(
  occasions: T[] | undefined,
  picked: readonly TimelineKind[],
) {
  return picked.length ? occasions?.filter((o) => shows(picked, o.kind)) : occasions
}

/** Yaklaşanlar satırı: izin (`segmentKind`) ya da gün (`occasion.kind`). */
type SoonItem = Segment | { occasion: { kind: OccasionKind } }

export const itemKind = (item: SoonItem): TimelineKind =>
  "occasion" in item && item.occasion ? item.occasion.kind : segmentKind(item as Segment)

export function pickItems<T extends SoonItem>(items: T[], picked: readonly TimelineKind[]) {
  return picked.length ? items.filter((it) => shows(picked, itemKind(it))) : items
}

/** Türe göre satır sayısı; olmayan tür haritada yok. */
export function countKinds(items: SoonItem[]): Map<TimelineKind, number> {
  const counts = new Map<TimelineKind, number>()
  for (const it of items) counts.set(itemKind(it), (counts.get(itemKind(it)) ?? 0) + 1)
  return counts
}

/** Seçiliyse çıkarır, değilse ekler. */
export function toggleKind(picked: readonly TimelineKind[], kind: TimelineKind): TimelineKind[] {
  return picked.includes(kind) ? picked.filter((k) => k !== kind) : [...picked, kind]
}
