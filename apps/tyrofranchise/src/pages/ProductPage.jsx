// Ürünün sayfası: nasıl gidiyor, kim satıyor, kim alıyor, fiyatı oynarsa ne olur.
import { useCallback, useMemo, useState } from "react"
import { Button, Find, go, money, num, pct } from "@tyro/ui"
import { board, customers, dealers, flow, monthKey, openDealer, packageMatrix, packages, provinces, setQuery, useSel } from "@/state/index.js"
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
      acts={tab !== "fiyat" && <Button kind="ink" onClick={() => setQuery({ sekme: "fiyat" })}>Fiyatı dene</Button>}
      kpis={[{ name: "Yıllık değer", v: money(p.arr), note: `${pct(p.share)} abonelik payı`, data: fl.slice(-13).map((m) => m.live), onClick: () => go("tahsilat", { gorunum: "aylar", urun: p.id }) }, { name: "Abonelik", v: num(p.live), up: <Up v={r?.growth} />, note: "90 günde", onClick: () => setQuery({ sekme: "musteriler" }) }, { name: "Yeni satış, 90 gün", v: num(p.fresh90), up: <Up v={r?.freshWas ? r.fresh / r.freshWas - 1 : null} />, note: `${num(r?.lost ?? 0)} kaçan`, onClick: () => go("enler", { konu: "bayi", olcu: "yeni", urun: p.id }) }, { name: "Yenileme oranı", v: p.breath == null ? "–" : pct(p.breath), note: "12 ayda", onClick: () => go("yenileme", { gorunum: "liste", urun: p.id }) }, { name: "Aylık fiyat", v: `₺${num(p.price)}`, note: p.trial ? `deneme, liste ₺${num(p.list)}` : `yıllık ₺${num(p.yearly)}`, onClick: () => setQuery({ sekme: "fiyat" }) }]}>
      {tab === "ozet" ? <Summary {...{ p, only, fl }} /> : tab === "fiyat" ? <PriceCard p={p} draft={draft} onDraft={setDraft} /> : <Buyers p={p} mine={mine} />}
    </Detail>
  )
}
function Summary({ p, only, fl }) {
  const rows = useSel(board, "bayi", 90, only), all = useSel(dealers), by = new Map(all.map((d) => [d.id, d])), sec = useSel(board, "sektor", 90, only).filter((x) => x.live).sort((a, b) => b.live - a.live).slice(0, 6), miss = useSel(packageMatrix).filter((r) => r.gap === p.i), places = useSel(board, "il", 90, only), at = useMemo(() => new Map(places.map((x) => [x.plate, x])), [places]), high = Math.max(1, ...places.map((x) => x.live)), names = useSel(provinces), top = rows[0]?.rev || 1
  const rise = useCallback((plate) => (at.get(plate)?.live ?? 0) / high, [at, high])
  const fill = (plate) => { const v = at.get(plate)?.live; return v ? `color-mix(in srgb, ${p.tone} ${Math.round(14 + Math.sqrt(v / high) * 76)}%, var(--fr-m0))` : "var(--fr-m0)" }
  return (
    <div className="fw-on2">
      <Card style={{ "--s": 7 }} name="Aylık tahsilat" side={MONEY_KEY}><Columns months={yearOf(fl)} tones={["var(--fr-renew)", "var(--fr-first)"]} card={monthCard()} label={`${p.name} aylık tahsilatı`} onPick={(m) => go("tahsilat", { gorunum: "aylar", ay: monthKey(m), urun: p.id })} /></Card>
      <Card style={{ "--s": 5 }} name="Nerede kullanılıyor?"><Turkey fill={fill} rise={rise} onProvince={(plate) => go("ag", { il: plate })} tip={(plate) => `${names.find((x) => x.plate === plate)?.name}: ${num(at.get(plate)?.live ?? 0)} abonelik`} /></Card>
      <Card style={{ "--s": 4 }} name="En çok satan bayiler" side={<More onClick={() => go("enler", { konu: "bayi", urun: p.id, gorunum: "tablo" })}>Hepsi</More>}><div className="fw-govde"><ul className="fw-sira" style={{ "--k": "minmax(0,1.2fr) minmax(2.5rem,1fr) 4.5rem" }}>{rows.slice(0, 5).map((r) => <li key={r.id}><button type="button" onClick={() => openDealer(r.id, "urunler")}><Dealer d={by.get(r.id) ?? all[0]} link={false} s={30} /><Fill v={r.rev / top} tone={p.tone} /><em>{money(r.rev)}</em></button></li>)}</ul></div></Card>
      <Card style={{ "--s": 4 }} name="Kimler kullanıyor?" side={<More onClick={() => go("musteriler", { gorunum: "sektorler", urun: p.id })}>Hepsi</More>}><div className="fw-govde"><ul className="fw-sira" style={{ "--k": "6.5rem minmax(0,1fr) 3rem" }}>{sec.map((x) => <li key={x.id}><button type="button" onClick={() => go("musteriler", { gorunum: "liste", sektor: x.id, urun: p.id })}><span>{x.name}</span><Fill v={x.live / sec[0].live} tone={p.tone} /><em>{num(x.live)}</em></button></li>)}</ul></div></Card>
      <Card style={{ "--s": 4 }} name="Satış fırsatı" side={miss.length > 0 && <More onClick={() => go("urunler", { gorunum: "bayiler", firsat: p.id })}>{num(miss.length)} bayi</More>}>{miss.length ? <><div className="fw-govde"><ul className="fw-sira" style={{ "--k": "minmax(0,1fr) auto" }}>{miss.slice(0, 5).map((r) => <li key={r.dealer}><button type="button" onClick={() => openDealer(r.dealer, "urunler")}><Dealer d={by.get(r.dealer)} link={false} s={30} /><em>{pct(r.cells[p.i] / r.live)}</em></button></li>)}</ul></div><footer className="fv-foot"><span>Ağda payı {pct(p.share)}</span></footer></> : <p className="fw-bos">Bütün bayiler ağ ortalamasında</p>}</Card>
    </div>
  )
}
function Buyers({ p, mine }) {
  const [q, setQ] = useState("")
  return <Card name={<Find value={q} onChange={setQ} placeholder="Müşteri ara" />} side={<Export file={`${p.name} müşterileri`} rows={mine} columns={CUST_EXPORT} />}><Table2 mine={mine} q={q} /></Card>
}
const Table2 = ({ mine, q }) => <Table label="Müşteriler" min={54} tel={["name", "arr", "state"]} find={q} rows={mine} columns={customerColumns()} sortBy={["arr", -1]} onPick={(c) => go(`musteriler/${c.id}`)} />
