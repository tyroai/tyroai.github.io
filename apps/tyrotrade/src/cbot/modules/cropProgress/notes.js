import { formatDate } from "@/freight/lib/format"
import { lastYearGaps, tableHasMissing } from "./cropData"

/** Eyalet tablosunun dipnotları: Kondisyon'un sabit eksikleri ayrı anlatılır, "—" notu yalnız gerçek eksikte. */
export function stateNotes(table, condition, t) {
  return [
    condition ? t("cbot.cropProgress.note.stateCondition") : null,
    tableHasMissing(table) ? t("cbot.cropProgress.note.missing") : null,
  ].filter(Boolean)
}

/** Grafikte geçen yıl çizgisi kesikse nedeni: o haftalarda rapor yayınlanmamış. Boşluk yoksa not yok. */
export function gapNote(season, year, t) {
  const gaps = lastYearGaps(season, year)
  if (!gaps.length) return null
  const day = (iso) => formatDate(iso)
  return t("cbot.cropProgress.note.gap", {
    n: gaps.reduce((sum, g) => sum + g.n, 0),
    ranges: gaps.map((g) => (g.from === g.to ? day(g.from) : `${day(g.from)} – ${day(g.to)}`)).join("; "),
  })
}
