// Birden çok ekranda geçen tablolar: müşteri, tahsilat. Sütunlar tek yerde durur, her ekranda aynı okunur.
import { day, money, moneyFull, num, rel } from "@tyro/ui"
import { BILLS, CUST, PAY_STATES } from "@/state/index.js"
import { State } from "@tyro/ui/look.jsx"
import { Cust } from "./parts.jsx"
import { Tile } from "./marks.jsx"

export const CState = ({ s }) => <State t={CUST[s].tone}>{CUST[s].label}</State>
export const Tiles = ({ list, s = 22 }) => <span className="fr-pullar">{list.map((i) => <Tile key={i} i={i} s={s} tip />)}</span>
export const dueText = (d) => (d == null ? "–" : d < 0 ? `${-d} gün geçti` : d === 0 ? "bugün" : `${num(d)} gün`)
export const customerColumns = ({ dealer = true, tight } = {}) => [
  { key: "name", title: "Müşteri", width: tight ? "32%" : "27%", render: (c) => <Cust c={c} sub={dealer ? `${c.dealerName}, ${c.city}` : c.type} /> },
  ...(tight ? [] : [{ key: "type", title: "Sektör", width: "12%" }]),
  { key: "pkgs", title: "Ürünler", width: tight ? "20%" : "16%", get: (c) => c.pkgs.length, render: (c) => <Tiles list={c.pkgs} s={tight ? 19 : 22} /> },
  { key: "live", title: tight ? "Adet" : "Abonelik", tip: "Açık abonelik", right: true, width: tight ? "7%" : "9%", render: (c) => num(c.live), total: (xs) => num(xs.reduce((s, c) => s + c.live, 0)) },
  { key: "arr", title: "Yıllık değer", right: true, width: "13%", render: (c) => <b>{money(c.arr)}</b>, total: (xs) => money(xs.reduce((s, c) => s + c.arr, 0)) },
  { key: "due", title: tight ? "Vade" : "Sıradaki vade", right: true, width: tight ? "10%" : "12%", render: (c) => (tight && c.due < 0 ? `−${-c.due} gün` : dueText(c.due)) },
  { key: "state", title: "Durum", width: tight ? "18%" : "14%", get: (c) => CUST[c.state].sira, render: (c) => <CState s={c.state} /> },
]
export const payColumns = ({ dealer = true, cust = true } = {}) => [
  { key: "date", title: "Tarih", width: "9%", get: (r) => r.day, render: (r) => <span data-tip={rel(r.date)}>{day(r.date)}</span> },
  ...(cust ? [{ key: "biz", title: "Müşteri", width: "21%", render: (r) => <Cust c={{ id: r.cust, name: r.biz, big: / Grubu$/.test(r.biz) }} s={28} sub={dealer ? r.dealerName : r.city} /> }] : []),
  { key: "pkgName", title: "Ürün", width: "12%", render: (r) => <span className="fw-kim"><Tile i={r.pkgNo} s={24} /><span>{r.pkgName}</span></span> },
  { key: "kind", title: "İşlem", width: "9%", render: (r) => <span className="fr-islem" data-k={r.kind}>{r.kind}</span> },
  { key: "plan", title: "Dönem", width: "7%" },
  { key: "gross", title: "Tutar", right: true, width: "10%", tip: "KDV dahil", render: (r) => <b data-tip={`KDV ${moneyFull(r.vat)}`}>{moneyFull(r.gross)}</b> },
  { key: "state", title: "Ödeme", width: "10%", get: (r) => PAY_STATES[r.state].label, render: (r) => <State t={{ odendi: "iyi", isleniyor: "yeni", iade: "kotu" }[r.state]} tip={r.way}>{PAY_STATES[r.state].label}</State> },
  { key: "bill", title: "Fatura", width: "11%", get: (r) => BILLS[r.bill].label, render: (r) => <State t={BILLS[r.bill].tone} tip={r.doc}>{BILLS[r.bill].label}</State> },
]
export const PAY_EXPORT = [{ title: "Kod", key: "code", width: 14 }, { title: "Tarih", key: "date", width: 12 }, { title: "Müşteri", key: "biz", width: 30 }, { title: "Bayi", key: "dealerName", width: 18 }, { title: "İl", key: "city", width: 14 }, { title: "Ürün", key: "pkgName", width: 14 }, { title: "İşlem", key: "kind", width: 12 }, { title: "Dönem", key: "plan" }, { title: "Net", key: "net", format: "#,##0.00" }, { title: "KDV", key: "vat", format: "#,##0.00" }, { title: "Toplam", key: "gross", format: "#,##0.00" }, { title: "Ödeme", get: (r) => PAY_STATES[r.state].label, key: "s" }, { title: "Fatura", get: (r) => BILLS[r.bill].label, key: "b" }, { title: "Belge no", key: "doc", width: 16 }]
export const CUST_EXPORT = [{ title: "Müşteri", key: "name", width: 32 }, { title: "Sektör", key: "type", width: 16 }, { title: "Bayi", key: "dealerName", width: 18 }, { title: "İl", key: "city", width: 14 }, { title: "Abonelik", key: "live" }, { title: "Cihaz", key: "devices" }, { title: "Yıllık değer", key: "arr", format: "#,##0" }, { title: "12 ayda ödenen", key: "paid12", format: "#,##0" }, { title: "Sıradaki vade, gün", key: "due" }, { title: "Durum", get: (c) => CUST[c.state].label, key: "st", width: 16 }]
