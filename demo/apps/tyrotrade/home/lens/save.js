// Excel: canlı gemiler, risk sırasıyla. Toplam satırı ekrandaki kahraman rakamla aynıdır.
import { downloadXlsx } from "@tyro/ui"
import { DAY, isoOf } from "../state/time.js"

const USD = '"$"#,##0', DATE = "d mmm yyyy"
const STAGE = { open: "No vessel", booked: "Named", load: "Loading", sea: "At sea", wait: "Waiting", berth: "At berth" }
/** Excel'in gün sayısı: saat dilimi kaymaz */
const serial = (t) => (t ? Math.floor(t / DAY) + 25569 : "")

const COLUMNS = [
  { title: "Ship", key: "label", width: 26 },
  { title: "From", key: "from", width: 16 }, { title: "To", key: "to", width: 16 },
  { title: "Cargo", key: "cargo", width: 16 }, { title: "Tonnes", key: "tons", width: 12, format: "#,##0" },
  { title: "Status", get: (s) => STAGE[s.stage] ?? "", width: 12 },
  { title: "Needs", get: (s) => (s.handled ? "Handled" : s.needs?.[0]?.text), width: 32 },
  { title: "Arrives", get: (s) => serial(s.notice), width: 13, format: DATE },
  { title: "Berths", get: (s) => serial(s.berthAt), width: 13, format: DATE },
  { title: "Finishes", get: (s) => serial(s.doneAt), width: 13, format: DATE },
  { title: "Demurrage per day", get: (s) => s.clock?.rate, width: 18, format: USD },
  { title: "So far", get: (s) => s.risk.soFar, width: 13, format: USD },
  { title: "To come", get: (s) => s.risk.toCome, width: 13, format: USD },
  { title: "At risk", get: (s) => s.risk.total, width: 13, format: USD },
]

export function saveRisk(w) {
  const rows = w.ships.filter((s) => s.stage !== "done").sort((a, b) => b.risk.total - a.risk.total || a.berthAt - b.berthAt)
  const m = w.money
  return downloadXlsx(`ships-at-risk-${isoOf(w.today)}`, [{ name: "Ships", columns: COLUMNS, rows: [...rows, { label: "Total", tons: m.tons, risk: m }] }])
}
