// Ürünün sayfası: nasıl gidiyor, kim satıyor, kim alıyor, fiyatı oynarsa ne olur.
import { useCallback, useMemo, useState } from "react"
import { Find, go, money, num, pct } from "@tyro/ui"
import { board, customers, dealers, flow, openDealer, packageMatrix, packages, provinces, useSel } from "@/state/index.js"
import { Card, Dealer, Export, More, Table, Up } from "@/look/parts.jsx"
import { Bar as Fill, Columns } from "@/look/charts.jsx"
import { Tile } from "@/look/marks.jsx"
import { Turkey } from "@/look/Turkey.jsx"
import { Detail, useTab } from "@/look/Detail.jsx"
import { CUST_EXPORT, customerColumns } from "@/look/tables.jsx"
import { monthCard, MONEY_KEY, yearOf } from "./Overview.jsx"
import { PriceCard } from "./Price.jsx"
import "./Products.css"

export function ProductPage({ id }) {
  const p = useSel(packages).find((x) => x.id === id), only = useMemo(() => ({ pkg: p?.i ?? 0 }), [p?.i]), r = useSel(board, "urun", 90, only)[0], fl = useSel(flow, only), list = useSel(customers), mine = useMemo(() => list.filter((c) => c.pkgs.includes(p?.i)), [list, p?.i])
  const tabs = [{ id: "ozet", label: "Özet" }, { id: "musteriler", label: "Müşteriler", n: num(mine.length) }, { id: "fiyat", label: "Fiyat" }], tab = useTab(tabs), [draft, setDraft] = useState(null)
  if (!p) return null
  return (
    <Detail home="urunler" tabs={tabs} tab={tab} tall={tab === "ozet"} mark={<Tile i={p.i} s={64} />} name={p.name} sub={p.note}
      kpis={[{ name: "Yıllık değer", v: money(p.arr), note: `${pct(p.share)} abonelik payı`, data: fl.slice(-13).map((m) => m.live) }, { name: "Tahsilat, 90 gün", v: money(r?.rev ?? 0), up: <Up v={r?.revGrowth} />, note: "önceki 90 gün" }, { name: "Abonelik", v: num(p.live), up: <Up v={r?.growth} />, note: "90 günde" }, { name: "Yeni satış, 90 gün", v: num(p.fresh90), up: <Up v={r?.freshWas ? r.fresh / r.freshWas - 1 : null} />, note: `${num(r?.lost ?? 0)} kaçan` }, { name: "Yenileme oranı", v: p.breath == null ? "–" : pct(p.breath), note: `${num(p.yearlyN)} yıllık, ${num(p.monthlyN)} aylık` }, { name: "Aylık fiyat", v: `₺${num(p.price)}`, note: p.trial ? `deneme, liste ₺${num(p.list)}` : `yıllık ₺${num(p.yearly)}` }]}>
      {tab === "ozet" ? <Summary {...{ p, only, fl }} /> : tab === "fiyat" ? <PriceCard p={p} draft={draft} onDraft={setDraft} /> : <Buyers p={p} mine={mine} />}
    </Detail>
  )
}
function Summary({ p, only, fl }) {
  const rows = useSel(board, "bayi", 90, only), all = useSel(dealers), by = new Map(all.map((d) => [d.id, d])), sec = useSel(board, "sektor", 90, only).filter((x) => x.live).sort((a, b) => b.live - a.live), miss = useSel(packageMatrix).filter((r) => r.gap === p.i), places = useSel(board, "il", 90, only), at = useMemo(() => new Map(places.map((x) => [x.plate, x])), [places]), high = Math.max(1, ...places.map((x) => x.live)), names = useSel(provinces), top = rows[0]?.rev || 1
  const rise = useCallback((plate) => (at.get(plate)?.live ?? 0) / high, [at, high])
  const fill = (plate) => { const v = at.get(plate)?.live; return v ? `color-mix(in srgb, ${p.tone} ${Math.round(14 + Math.sqrt(v / high) * 76)}%, var(--fr-m0))` : "var(--fr-m0)" }
  return (
    <div className="fw-on2">
      <Card style={{ "--s": 7 }} name="Aylık tahsilat" side={MONEY_KEY}><Columns months={yearOf(fl)} tones={["var(--fr-renew)", "var(--fr-first)"]} card={monthCard()} label={`${p.name} aylık tahsilatı`} /></Card>
      <Card style={{ "--s": 5 }} name="Nerede kullanılıyor?"><Turkey fill={fill} rise={rise} onProvince={(plate) => go("ag", { il: plate })} tip={(plate) => `${names.find((x) => x.plate === plate)?.name}: ${num(at.get(plate)?.live ?? 0)} abonelik`} /></Card>
      <Card style={{ "--s": 4 }} name="En çok satan bayiler" side={<More onClick={() => go("enler", { konu: "bayi", urun: p.id })}>Sıralama</More>}><div className="fw-govde"><ul className="fw-sira" style={{ "--k": "minmax(0,1.2fr) minmax(2.5rem,1fr) 4.5rem" }}>{rows.slice(0, 10).map((r) => <li key={r.id}><button type="button" onClick={() => openDealer(r.id, "urunler")}><Dealer d={by.get(r.id) ?? all[0]} link={false} s={30} /><Fill v={r.rev / top} tone={p.tone} /><em>{money(r.rev)}<small><Up v={r.revGrowth} d={0} /></small></em></button></li>)}</ul></div></Card>
      <Card style={{ "--s": 4 }} name="Kimler kullanıyor?"><div className="fw-govde"><ul className="fw-sira" style={{ "--k": "6.5rem minmax(0,1fr) 3rem" }}>{sec.map((x) => <li key={x.id}><button type="button" onClick={() => go("musteriler", { sektor: x.id, urun: p.id })}><span>{x.name}</span><Fill v={x.live / sec[0].live} tone={p.tone} /><em>{num(x.live)}</em></button></li>)}</ul></div></Card>
      <Card style={{ "--s": 4 }} name="Satış fırsatı" side={miss.length > 0 && <span className="ty-3 ty-s">{num(miss.length)} bayi</span>}>{miss.length ? <><div className="fw-govde"><ul className="fw-sira" style={{ "--k": "minmax(0,1fr) auto" }}>{miss.slice(0, 12).map((r) => <li key={r.dealer}><button type="button" onClick={() => openDealer(r.dealer, "urunler")}><Dealer d={by.get(r.dealer)} link={false} s={30} /><em>{pct(r.cells[p.i] / r.live)}<small>payı</small></em></button></li>)}</ul></div><footer className="fv-foot"><span>Ağda payı {pct(p.share)}, bu bayiler geride</span></footer></> : <p className="fw-bos">Bütün bayiler ağ ortalamasında</p>}</Card>
    </div>
  )
}
function Buyers({ p, mine }) {
  const [q, setQ] = useState("")
  return <Card name={<Find value={q} onChange={setQ} placeholder="Müşteri ara" />} side={<Export file={`${p.name} müşterileri`} rows={mine} columns={CUST_EXPORT} />}><Table2 mine={mine} q={q} /></Card>
}
const Table2 = ({ mine, q }) => <Table label="Müşteriler" min={54} find={q} rows={mine} columns={customerColumns()} sortBy={["arr", -1]} onPick={(c) => go(`musteriler/${c.id}`)} />
