import { formatNumber } from "@/freight/lib/format"
import { MISSING } from "./format"
import { isNum, myLabel } from "./numeric"
import { shareOf } from "./target"

const thousand = (v) => (isNum(v) ? formatNumber(v, 0) : MISSING)

export function progressTable(model, t) {
  const rows = model.rows.map((r) => ({ ...r, share: shareOf(r.value, isNum(r.total) ? r.total * 1000 : null) }))
  return {
    shares: rows.map((r) => r.share),
    current: rows.findIndex((r) => r.my === model.current),
    columns: [
      { key: "my", label: t("cbot.exportSales.progress.col.my") },
      { key: "sold", label: t("cbot.exportSales.progress.col.sold"), term: "salesCommitments", align: "right" },
      { key: "total", label: t("cbot.exportSales.progress.col.total"), term: "salesProgressTotal", align: "right" },
      { key: "share", label: t("cbot.exportSales.progress.col.share"), align: "right" },
    ],
    rows: rows.map((r) => [
      myLabel(r.my),
      thousand(r.value / 1000),
      thousand(r.total),
      isNum(r.share) ? t("cbot.exportSales.pct", { v: formatNumber(r.share, 0) }) : MISSING,
    ]),
  }
}
