// Ürünler: Vitrin ürünü tanıtır, Bayi tablosu kimin ne sattığını ve fırsatı gösterir, Fiyat denemesi sonucu önceden hesaplar.
import { useMemo } from "react"
import { go, money, num, pct, useRoute } from "@tyro/ui"
import { board, dealers, flow, openDealer, packageMatrix, PACKAGES, packages, setQuery, useSel, view } from "@/state/index.js"
import { Bar, Big, Card, Dealer, Export, finder, hitsOf, Key, None, Page, Pills, REGION_PICK, Up, useLook, useSift } from "@/look/parts.jsx"
import { Bar as Fill, Trend } from "@/look/charts.jsx"
import { Tile } from "@/look/marks.jsx"
import { PriceLab } from "./Price.jsx"
import "./Customers.css"
import "./Products.css"

const LOOKS = [{ id: "vitrin", label: "Vitrin" }, { id: "bayiler", label: "Bayi tablosu" }, { id: "fiyat", label: "Fiyat denemesi" }]
export function Products() {
  const sift = useSift(), { query } = useRoute("genel"), [look, setLook] = useLook("urunler", LOOKS), list = useSel(packages), total = list.reduce((s, p) => s + p.arr, 0), View = { vitrin: Showcase, bayiler: Matrix, fiyat: PriceLab }[look]
  return (
    <Page name="Ürünler" sub={`${num(list.length)} ürün, yıllık ${money(total)}`} looks={LOOKS} look={look} onLook={setLook}
      acts={<Export file="Ürünler" rows={list} columns={[{ title: "Ürün", key: "name", width: 16 }, { title: "Açıklama", key: "note", width: 34 }, { title: "Aylık fiyat", key: "price", format: "#,##0" }, { title: "Abonelik", key: "live" }, { title: "Yıllık değer", key: "arr", format: "#,##0" }, { title: "Yenileme", key: "breath", format: "0.0%" }, { title: "Yeni, 90 gün", key: "fresh90" }, { title: "Satan bayi", key: "dealers" }]} />}
      bar={look === "fiyat" ? <span className="ur-bosbar" /> : <Bar sift={sift} find={look === "bayiler" ? "Bayi ya da il ara" : "Ürün, bayi ara"} hits={hitsOf(look === "bayiler" ? ["bayi"] : ["urun", "bayi"])} picks={[REGION_PICK]} />}>
      <View {...{ list, sift, query }} />
    </Page>
  )
}
function Showcase({ list, sift }) {
  const only = useMemo(() => (sift.bolge ? { region: sift.bolge } : {}), [sift.bolge]), rows = useSel(board, "urun", 90, only), by = new Map(rows.map((r) => [r.id, r])), total = rows.reduce((s, r) => s + r.rev, 0) || 1, ok = finder(sift.q), shown = list.filter((p) => ok(p.name, p.note)).sort((a, b) => (by.get(b.id)?.rev ?? 0) - (by.get(a.id)?.rev ?? 0))
  if (!shown.length) return <Card><None onClear={sift.clear} /></Card>
  return <div className="ur-vitrin" data-light="vitrin">{shown.map((p) => <Product key={p.id} p={p} r={by.get(p.id)} total={total} region={sift.bolge} />)}</div>
}
function Product({ p, r, total, region }) {
  const fl = useSel(flow, useMemo(() => ({ pkg: p.i, ...(region && { region }) }), [p.i, region])), best = useSel(board, "bayi", 90, useMemo(() => ({ pkg: p.i, ...(region && { region }) }), [p.i, region]))[0], all = useSel(dealers)
  return (
    <button type="button" className="ur-kart" style={{ "--tone": p.tone }} onClick={() => go(`urunler/${p.id}`)} data-light={`urun-${p.id}`}>
      <span className="ur-bas"><Tile i={p.i} s={56} /><span><b>{p.name}</b><small>{p.note}</small></span><em>₺{num(p.price)}<small>aylık</small></em></span>
      <span className="ur-para"><span><label>Tahsilat, 90 gün</label><Big>{money(r?.rev ?? 0)}</Big><Up v={r?.revGrowth} /></span><Trend data={fl.slice(-13).map((m) => m.live)} w={150} h={52} tone={p.tone} fill /></span>
      <span className="ur-pay2"><Fill v={(r?.rev ?? 0) / total} tone={p.tone} /><small>{pct((r?.rev ?? 0) / total)} pay</small></span>
      <span className="by-uc"><span><b>{num(r?.live ?? 0)}</b><small>abonelik</small></span><span><b>{num(r?.fresh ?? 0)}</b><small>yeni, 90 gün</small></span><span><b>{r?.breath == null ? "–" : pct(r.breath)}</b><small>yenileme</small></span></span>
      {best && <span className="ur-en"><Dealer d={all.find((d) => d.id === best.id) ?? all[0]} link={false} sub="En çok satan bayi" s={30} /><em>{money(best.rev)}</em></span>}
    </button>
  )
}
/** Bayi × ürün: koyu hücre bayinin satışında o ürünün payı, kesikli hücre satış fırsatı */
function Matrix({ sift, query }) {
  const rows = useSel(packageMatrix), all = useSel(dealers), by = useMemo(() => new Map(all.map((d) => [d.id, d])), [all]), ok = finder(sift.q), own = view.use((v) => v.dealer), on = PACKAGES.findIndex((p) => p.id === query.firsat)
  const base = rows.filter((r) => { const d = by.get(r.dealer); return (!sift.bolge || d.region === sift.bolge) && ok(d.name, d.city) }), list = base.filter((r) => on < 0 || r.gap === on), share = PACKAGES.map((_, i) => base.reduce((s, r) => s + r.cells[i], 0) / Math.max(1, base.reduce((s, r) => s + r.live, 0)))
  return (
    <Card light="matris" name={own ? "Ürün dağılımı" : <Pills label="Satış fırsatı" value={query.firsat} onPick={(v) => setQuery({ firsat: v })} items={PACKAGES.map((p) => ({ id: p.id, label: p.name, tone: p.tone, tip: "Bu üründe geride kalan bayiler", n: base.filter((r) => r.gap === p.i).length })).filter((x) => x.n)} />} side={<Key items={[["Satış fırsatı", "kesik", "var(--ty-ink)"]]} />}>
      {list.length ? <div className="mu-izgara ur-izgara"><table><colgroup><col style={{ width: "21%" }} /><col style={{ width: "9%" }} />{PACKAGES.map((p) => <col key={p.id} />)}</colgroup>
        <thead><tr><th>Bayi</th><th style={{ textAlign: "center" }}>Abonelik</th>{PACKAGES.map((p) => <th key={p.id}><button type="button" onClick={() => go(`urunler/${p.id}`)}><Tile i={p.i} s={28} />{p.name}<small>ağda {pct(share[p.i])}</small></button></th>)}</tr></thead>
        <tbody>{list.map((r) => <tr key={r.dealer} tabIndex={0} onClick={() => openDealer(r.dealer, "urunler")} onKeyDown={(e) => e.key === "Enter" && openDealer(r.dealer, "urunler")}><th scope="row"><Dealer d={by.get(r.dealer)} link={false} s={30} /></th><td>{num(r.live)}</td>{r.cells.map((n, i) => <td key={i} className="isi" data-firsat={r.gap === i || undefined} style={{ "--tone": PACKAGES[i].tone, "--k": `${Math.round(Math.min(1, n / r.live / 0.5) * 56)}%` }} data-tip={`${r.name}, ${PACKAGES[i].name}: ${num(n)} abonelik${r.gap === i ? `, ağ ortalaması ${pct(share[i])}` : ""}`}>{pct(n / r.live)}</td>)}</tr>)}</tbody></table></div> : <None onClear={() => { sift.clear(); setQuery({ firsat: null }) }} />}
      <footer className="fv-foot"><span>{num(list.length)} bayi, her satır yüzde 100</span><span>Kesikli hücre: ağ ortalamasının belirgin altında</span></footer>
    </Card>
  )
}
