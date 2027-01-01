// Bayi defteri: aynı bayiler satır satır; Excel'e iner.
import { useMemo, useState } from "react"
import Download01Icon from "@hugeicons/core-free-icons/Download01Icon"
import { Button, curve, day, Delta, downloadXlsx, Find, iso, Ledger, Meter, num, pct, toast, usePhone } from "@tyro/ui"
import { dateOf, MOODS, openDealer, pulse, seek, TIERS, TODAY } from "@/state/index.js"
import { houseOf } from "./house.js"
import { Shop, ShopDefs } from "./Shop.jsx"

const rank = (d) => TIERS.findIndex((t) => t.id === d.tier)
const Pulse = ({ id }) => { const v = pulse(id).map((p) => p.live), top = Math.max(...v, 1), pts = v.map((x, i) => [2 + i * 3, 21 - (x / top) * 18]); return <svg width="78" height="24" className="by-line" aria-hidden="true"><path d={curve(pts)} /><circle cx={pts[24][0]} cy={pts[24][1]} r="2.200" /></svg> }
const COLS = [
  { key: "name", title: "Bayi", width: "15rem", get: (d) => d.name, render: (d) => { const h = houseOf(d); return <span className="by-cell"><span className="by-mini"><Shop house={h} sign={false} /></span><span><b>{d.name}</b><small>{d.city}</small></span></span> } },
  { key: "score", title: "Puan", right: true, render: (d) => <span className="by-meter"><Meter v={d.score} max={100} tone={d.mood === "sonuyor" ? "var(--ty-bad)" : "var(--ty-light)"} label={MOODS[d.mood].label} />{d.score}</span> },
  { key: "pulse", title: "Nabız", tip: "24 ay, canlı abonelik", get: (d) => d.live, render: (d) => <Pulse id={d.id} />, sort: false },
  { key: "live", title: "Abonelik", right: true, render: (d) => num(d.live), total: (r) => num(r.reduce((s, d) => s + d.live, 0)) },
  { key: "growth", title: "Büyüme", right: true, tip: "90 gün öncesine göre", render: (d) => (d.growth == null ? <span className="ty-3">yeni</span> : <Delta v={d.growth} />) },
  { key: "breath", title: "Yenileme", right: true, tip: "Son bir yıl, yıllık abonelikler", render: (d) => pct(d.breath) },
  { key: "goal", title: "Hedef", right: true, tip: "90 günde yeni abonelik", get: (d) => d.fresh90 / d.target, render: (d) => `${d.fresh90}/${d.target}` },
  { key: "tier", title: "Kademe", get: rank, render: (d) => <span className="by-tier" data-n={rank(d) + 1}><i /><i /><i />{d.tier}</span> },
  { key: "seen", title: "Son ziyaret", right: true, render: (d) => (d.seen == null ? "–" : `${d.seen} gün`) },
  { key: "contract", title: "Sözleşme", right: true, render: (d) => <span className={d.contract <= 60 ? "by-soon" : undefined}>{day(dateOf(d.contract))} {String(dateOf(d.contract).getFullYear()).slice(2)}</span> },
]
const LIRA = '#,##0 "₺"', PCT = "0.0%"
const SHEET = [{ title: "Bayi", key: "name", width: 18 }, { title: "Şehir", key: "city", width: 14 }, { title: "Bölge", key: "region", width: 20 }, { title: "Kademe", key: "tier", width: 10 }, { title: "Puan", key: "score", width: 8 }, { title: "Canlı abonelik", key: "live", width: 15 }, { title: "Büyüme (90 gün)", key: "growth", width: 16, format: PCT }, { title: "Yenileme oranı", key: "breath", width: 15, format: PCT }, { title: "Yeni (90 gün)", key: "fresh90", width: 14 }, { title: "Hedef", key: "target", width: 8 }, { title: "Yıllık ciro", key: "arr", width: 14, format: LIRA }, { title: "Son ziyaret (gün)", key: "seen", width: 17 }, { title: "Sözleşme bitişi", get: (d) => iso(dateOf(d.contract)), width: 16 }, { title: "Temsilci", key: "repName", width: 18 }]
// Telefonda yana kaydırma yok: ad, puan, canlı, büyüme. Gerisi mercekte
const SMALL = COLS.filter((c) => ["name", "score", "live", "growth"].includes(c.key)).map((c) => ({ ...c, width: { score: "3rem", live: "3.5rem", growth: "4.75rem" }[c.key], ...(c.key === "score" && { render: (d) => <b className={d.mood === "sonuyor" ? "by-soon" : undefined}>{d.score}</b> }) }))
export function DealerLedger({ list, hero, open, order }) {
  const phone = usePhone()
  const [q, setQ] = useState(""), start = useMemo(() => ({ boy: ["live", -1], isik: ["score", -1], ziyaret: ["seen", -1], bolge: ["name", 1] })[order.id], [order])
  const rows = useMemo(() => seek(list, q, (d) => [d.name, d.city, d.district, d.region, d.owner, d.tier, d.repName, MOODS[d.mood].label]), [list, q])
  const save = () => { downloadXlsx(`bayiler-${iso(TODAY)}`, [{ name: "Bayiler", columns: SHEET, rows }]); toast(`${rows.length} bayi indirildi`) }
  return (
    <div className="ty-page by-book">
      <ShopDefs />
      <div className="by-book-top">{hero}<span className="ty-gap" /><Find value={q} onChange={setQ} style={{ width: "12rem" }} /><Button kind="soft" icon={Download01Icon} tip="Excel indir" onClick={save} /></div>
      <Ledger columns={phone ? SMALL : COLS} rows={rows} empty="Böyle bir bayi yok" sortBy={start} picked={open} onPick={(d) => openDealer(d.id)} label="Bayi defteri" />
    </div>
  )
}
