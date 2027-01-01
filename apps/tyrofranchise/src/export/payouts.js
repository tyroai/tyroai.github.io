import { downloadXlsx, iso, slug } from "@tyro/ui"
import { PAYOUT_STATES, payoutLines } from "@/state/index.js"

const LIRA = '#,##0 "₺"', PCT = "0%"
const HEAD = [
  { title: "Bayi", key: "name", width: 18 }, { title: "Kademe", key: "tier", width: 10 }, { title: "Bölge", key: "region", width: 20 }, { title: "İlk satış", key: "sales", width: 13, format: LIRA }, { title: "Yenileme", key: "renewals", width: 13, format: LIRA },
  { title: "İlk satış oranı", get: (r) => r.rates.first, width: 14, format: PCT }, { title: "Yenileme oranı", get: (r) => r.rates.renew, width: 14, format: PCT }, { title: "İlk satış payı", key: "first", width: 14, format: LIRA }, { title: "Yenileme payı", key: "renew", width: 14, format: LIRA }, { title: "Prim", key: "bonus", width: 11, format: LIRA },
  { title: "Marka katkısı", get: (r) => -r.brand, width: 14, format: LIRA }, { title: "İade kesintisi", get: (r) => -r.claw, width: 14, format: LIRA }, { title: "Düzeltme", key: "adjust", width: 11, format: LIRA }, { title: "Devir", key: "carry", width: 11, format: LIRA }, { title: "Net", key: "net", width: 13, format: LIRA }, { title: "Durum", get: (r) => PAYOUT_STATES[r.status].label, width: 16 }, { title: "İtiraz", get: (r) => (r.dispute ? `${r.dispute.reason} ${r.dispute.amount}` : ""), width: 20 },
]
const LINES = [{ title: "Tarih", get: (l) => iso(l.date), width: 12 }, { title: "İşletme", key: "biz", width: 30 }, { title: "Tür", key: "kind", width: 11 }, { title: "Paket", key: "pkg", width: 11 }, { title: "Matrah (KDV hariç)", key: "net", width: 18, format: LIRA }, { title: "Pay", key: "share", width: 12, format: LIRA }]
/** Tek bayi: döküm ve dayandığı ödemeler */
export const payoutXlsx = (p, lines) => downloadXlsx(`hakedis-${p.month}-${slug(p.name)}`, [{ name: "Hakediş", columns: HEAD, rows: [p] }, { name: "Ödemeler", columns: LINES, rows: lines }])
/** Bütün ay: bayiler ve bütün satırlar */
export const monthXlsx = (month, rows) => downloadXlsx(`hakedis-${month}`, [{ name: "Hakediş", columns: HEAD, rows }, { name: "Ödemeler", columns: [{ title: "Bayi", key: "dealer", width: 18 }, ...LINES], rows: rows.flatMap((r) => payoutLines(r.id).map((l) => ({ ...l, dealer: r.name }))) }])
