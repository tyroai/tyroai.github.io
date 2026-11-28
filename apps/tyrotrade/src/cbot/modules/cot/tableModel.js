import { formatDate } from "@/freight/lib/format"
import { CHART_GROUPS } from "./logic"
import { COLUMN_TERM } from "./terms"

/**
 * Tablo modeli: ekrandaki tablo ile PNG AYNI satırlardan çizilir, iki yüzey ayrışmasın. `key` ve
 * `term` (sütun), `ids` (satır → grup) yalnız ekrandaki terim ipucu ve işaretli hücre içindir;
 * PNG yalnız etiket, hiza ve metin okur (`pngTable`). Satırlar gösterge ile aynı sırada: ana seri
 * (Managed Money) ilk.
 */
export function buildTable(snapshot, fmt, t) {
  const right = { align: "right" }
  const columns = [
    { key: "group", label: t("cbot.cot.col.group") },
    { key: "long", label: t("cbot.cot.col.long"), term: COLUMN_TERM.long, ...right },
    { key: "short", label: t("cbot.cot.col.short"), term: COLUMN_TERM.short, ...right },
    // "Net" ilk geçtiği başlıkta açıklanır; sonraki net sütunları yinelemez.
    { key: "net", label: t("cbot.cot.col.net"), term: COLUMN_TERM.net, ...right },
    { key: "netPrev", label: t("cbot.cot.col.netPrev"), ...right },
    { key: "netLastYear", label: t("cbot.cot.col.netLastYear"), ...right },
    { key: "change", label: t("cbot.cot.col.change"), ...right },
    { key: "share", label: t("cbot.cot.col.share"), term: COLUMN_TERM.share, ...right },
  ]
  const groups = CHART_GROUPS.map((id) => snapshot.groups.find((g) => g.id === id))
  const rows = groups.map((g) => [
    t(`cbot.cot.group.${g.id}`),
    fmt.int(g.long),
    fmt.int(g.short),
    fmt.int(g.net),
    fmt.int(g.netPrev),
    fmt.int(g.netLastYear),
    fmt.signed(g.change),
    fmt.pct(g.shareOfOi),
  ])
  return { columns, rows, ids: groups.map((g) => g.id) }
}

/** PNG tablosu: ekrana özgü alanlar gitmez. */
export const pngTable = (model) => ({
  columns: model.columns.map(({ label, align }) => ({ label, align })),
  rows: model.rows,
})

/** Açık pozisyon bilgisi (başındaki etiket `Term` ile ayrıca çizilir). Eksik değer "—" yazılır. */
export function oiText(snapshot, fmt, t) {
  const oi = snapshot.oi
  return t("cbot.cot.oiLine", {
    value: fmt.int(oi.value),
    unit: t("cbot.cot.unit"),
    change: fmt.signed(oi.change),
    prev: fmt.int(oi.prev),
    lastYear: fmt.int(oi.lastYear),
  })
}

export function compareText(snapshot, t) {
  return t("cbot.cot.compareLine", {
    prev: snapshot.prevPeriod ? formatDate(snapshot.prevPeriod) : "—",
    lastYear: snapshot.lastYearPeriod ? formatDate(snapshot.lastYearPeriod) : "—",
  })
}
