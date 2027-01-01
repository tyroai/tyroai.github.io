// Excel: canlı gemiler, risk sırasıyla. Toplam satırı ekrandaki kahraman rakamla aynıdır.
import { downloadXlsx } from "@tyro/ui"
import { DAY, isoOf } from "../state/time.js"
import { tx, word } from "../state/words.js"

const USD = '"$"#,##0', DATE = "d mmm yyyy"
const stage = (k) => ({ open: tx("Gemisi yok", "No vessel"), booked: tx("Gemisi belli", "Named"), load: tx("Yüklüyor", "Loading"), sea: tx("Denizde", "At sea"), wait: tx("Bekliyor", "Waiting"), berth: tx("Rıhtımda", "At berth") }[k] ?? "")
/** Excel'in gün sayısı: saat dilimi kaymaz */
const serial = (t) => (t ? Math.floor(t / DAY) + 25569 : "")

const columns = () => [
  { title: tx("Gemi", "Ship"), key: "label", width: 26 },
  { title: tx("Yükleme", "From"), key: "from", width: 16 }, { title: tx("Boşaltma", "To"), key: "to", width: 16 },
  { title: tx("Yük", "Cargo"), get: (s) => word(s.cargo), width: 16 }, { title: tx("Ton", "Tonnes"), key: "tons", width: 12, format: "#,##0" },
  { title: tx("Durum", "Status"), get: (s) => stage(s.stage), width: 12 },
  { title: tx("Bekleyen iş", "Needs"), get: (s) => (s.handled ? tx("Ele alındı", "Handled") : s.needs?.[0]?.text), width: 32 },
  { title: tx("Varış", "Arrives"), get: (s) => serial(s.notice), width: 13, format: DATE },
  { title: tx("Yanaşma", "Berths"), get: (s) => serial(s.berthAt), width: 13, format: DATE },
  { title: tx("Bitiş", "Finishes"), get: (s) => serial(s.doneAt), width: 13, format: DATE },
  { title: tx("Günlük demuraj", "Demurrage per day"), get: (s) => s.clock?.rate, width: 18, format: USD },
  { title: tx("Bugüne dek", "So far"), get: (s) => s.risk.soFar, width: 13, format: USD },
  { title: tx("Gelecek", "To come"), get: (s) => s.risk.toCome, width: 13, format: USD },
  { title: tx("Riskte", "At risk"), get: (s) => s.risk.total, width: 13, format: USD },
]

/** Anasayfadaki liste: kâr sütunuyla */
export function saveShips(w, rows) {
  const cols = [...columns(), { title: tx("Beklenen kâr", "Expected profit"), get: (s) => s.pl?.atPlan ?? "", width: 15, format: USD }]
  const sum = (f) => rows.reduce((a, s) => a + (f(s) ?? 0), 0)
  return downloadXlsx(`${tx("gemiler", "ships")}-${isoOf(w.today)}.xlsx`, [{ name: tx("Gemiler", "Ships"), columns: cols, rows: [...rows, { label: tx("Toplam", "Total"), tons: sum((s) => s.tons), risk: { soFar: sum((s) => s.risk.soFar), toCome: sum((s) => s.risk.toCome), total: sum((s) => s.risk.total) }, pl: { atPlan: sum((s) => s.pl?.atPlan) } }] }])
}

export function saveRisk(w) {
  const rows = w.ships.filter((s) => s.stage !== "done").sort((a, b) => b.risk.total - a.risk.total || a.berthAt - b.berthAt)
  const m = w.money
  return downloadXlsx(`${tx("riskteki-gemiler", "ships-at-risk")}-${isoOf(w.today)}`, [{ name: tx("Gemiler", "Ships"), columns: columns(), rows: [...rows, { label: tx("Toplam", "Total"), tons: m.tons, risk: m }] }])
}
