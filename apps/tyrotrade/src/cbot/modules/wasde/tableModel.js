import { flagAt } from "./compare"
import { priorPeriod } from "./model"
import { COLUMN_TERM } from "./terms"
import { formatDate } from "@/freight/lib/format"

/**
 * Bilanço tablosu modeli: ekranın tablosu ile PNG dışa aktarımı AYNI nesneden çizilir, böylece
 * iki yüzey ayrışmaz. Bayrak (Est./Proj.) sütun başlığında yazılır: bir yayında aynı yıl için
 * bütün satırlarda aynıdır, her satıra tekrarlamak yalnız gürültü olurdu. `term` (sütun), `id`
 * (satır) ve `delta` (değişim sütunu) yalnız ekran içindir; PNG etiket, alt satır ve hizayı okur.
 */
function stamp(parts) {
  return parts.filter(Boolean).join(" · ")
}

export function buildTable({ rows, releases, i, period, t, fmt }) {
  const last = priorPeriod(period)
  const hasPrevious = rows.some((r) => r.previous !== null)
  const hasLast = rows.some((r) => r.lastYear !== null)
  const flagText = (idx, p, has) => (has ? fmt.flag(flagAt(releases, idx, p)) : null)
  const columns = [
    { label: t("cbot.wasde.col.item") },
    { label: t("cbot.wasde.col.unit") },
    {
      label: t("cbot.wasde.col.current"),
      sub: stamp([period, flagText(i, period, true), formatDate(releases[i].date)]),
      align: "right",
    },
    {
      label: t("cbot.wasde.col.previous"),
      sub: i > 0 ? stamp([period, flagText(i - 1, period, hasPrevious), formatDate(releases[i - 1].date)]) : null,
      align: "right",
    },
    { label: t("cbot.wasde.col.change"), align: "right", delta: true },
    { label: t("cbot.wasde.col.lastYear"), term: COLUMN_TERM.lastYear, sub: stamp([last, flagText(i, last, hasLast)]), align: "right" },
  ]
  const body = rows.map((r) => ({
    key: r.key,
    id: r.id,
    sub: r.sub,
    cells: [
      fmt.metric(r.label, r.name),
      fmt.unit(r.unit),
      fmt.num(r.value, r.decimals),
      fmt.num(r.previous, r.decimals),
      fmt.signed(r.change, r.decimals),
      fmt.num(r.lastYear, r.decimals),
    ],
  }))
  return { columns, rows: body }
}

/** PNG tablosu: başlıkla alt satır tek etikette birleşir (kanvas tek satır başlık çizer). */
export function pngTable(model) {
  return {
    columns: model.columns.map((c) => ({ label: stamp([c.label, c.sub]), align: c.align })),
    rows: model.rows.map((r) => r.cells),
  }
}
