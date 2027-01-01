// Ağ: bayiler nerede, neresi boş. Harita bütün ağı canlı gösterir, İller sıralar ve karşılaştırır, Bölgeler yan yana koyar.
import { useCallback, useMemo, useState } from "react"
import { Button, go, money, num, pct, Segmented, signedPct } from "@tyro/ui"
import { REGIONS } from "@tyro/world"
import { board, candidatesFor, dealers, flow, provinces, setQuery, useSel, view } from "@/state/index.js"
import { Bar, Big, Card, Dealer, Export, finder, hitsOf, More, None, Page, Person, REGION_PICK, Silhouette, Stars, Up, useLook, useSift } from "@/look/parts.jsx"
import { Bar as Fill, Trend } from "@/look/charts.jsx"
import { RegionShape, shade, Turkey } from "@/look/Turkey.jsx"
import { pinOf } from "./Overview.jsx"
import { PinKey } from "./Dealers.jsx"
import { Kabartma } from "@/network/Kabartma.jsx"
import "./Network.css"

const LOOKS = [{ id: "kabartma", label: "Harita" }, { id: "harita", label: "İller" }, { id: "bolgeler", label: "Bölgeler" }]
const SHOW = [{ id: "abonelik", label: "Abonelik", f: num }, { id: "ciro", label: "Tahsilat", f: money, tip: "Son 30 gün" }, { id: "buyume", label: "Büyüme", f: (v) => signedPct(v), tip: "Üç ay öncesine göre" }, { id: "kayip", label: "Kaçan", f: num, tip: "Son 30 gün" }, { id: "bosluk", label: "Boş pazar", f: num, tip: "Alınmamış işletme" }]
const mix = (c, k) => `color-mix(in srgb, ${c} ${Math.round(18 + Math.min(1, k) * 72)}%, var(--fr-m0))`

/** İl satırları: bayilerinden toplanır */
function usePlaces() {
  const ps = useSel(provinces), rows = useSel(board, "bayi", 30), ds = useSel(dealers)
  return useMemo(() => { const at = new Map(rows.map((r) => [r.id, r])), by = new Map(ds.map((d) => [d.id, d])); return ps.map((p) => { const xs = p.dealers.map((id) => by.get(id)).filter(Boolean), was = xs.reduce((s, d) => s + d.was, 0); return { ...p, list: xs, ciro: p.dealers.reduce((s, id) => s + (at.get(id)?.rev ?? 0), 0), kayip: p.dealers.reduce((s, id) => s + (at.get(id)?.lost ?? 0), 0), abonelik: p.live, buyume: was >= 8 ? p.live / was - 1 : null, bosluk: p.gap } }) }, [ps, rows, ds])
}
export function Network({ query }) {
  const sift = useSift(), [look, setLook] = useLook("ag", LOOKS), own = view.use((v) => v.dealer), show = SHOW.find((s) => s.id === query.olcu) ?? SHOW[0], places = usePlaces(), plate = +query.il || null, View = { harita: Flat, kabartma: Deep, bolgeler: Regions }[look]
  return (
    <Page name="Ağ" sub={`${num(places.reduce((s, p) => s + p.dealers.length, 0))} bayi, ${num(places.filter((p) => !p.empty).length)} il`} looks={own ? LOOKS.slice(0, 2) : LOOKS} look={look} onLook={setLook}
      acts={<Export file="İller" rows={places} columns={[{ title: "İl", key: "name", width: 20 }, { title: "Bölge", key: "region", width: 18 }, { title: "Bayi", get: (p) => p.dealers.length, key: "n" }, { title: "Abonelik", key: "live" }, { title: "Tahsilat, 30 gün", key: "ciro", format: "#,##0" }, { title: "Boş pazar", key: "gap" }, { title: "Boş pazarın yıllık değeri", key: "worth", format: "#,##0" }]} />}
      bar={look === "kabartma" ? null : <Bar sift={sift} find="Bayi ya da il ara" hits={hitsOf(["il", "bayi"])} picks={own ? [] : [{ ...REGION_PICK }]}>{look !== "bolgeler" && <Segmented label="Ölçü" options={SHOW} value={show.id} onChange={(v) => setQuery({ olcu: v })} />}</Bar>}>
      <View {...{ sift, show, places, plate, query, own }} />
    </Page>
  )
}
const pick = (now) => (p) => setQuery({ il: now === p ? null : p })
function Flat({ sift, show, places, plate, own }) {
  const by = useMemo(() => new Map(places.map((p) => [p.plate, p])), [places]), top = Math.max(1e-9, ...places.map((p) => Math.abs(p[show.id] ?? 0))), ds = useSel(dealers), pins = useMemo(() => (show.id === "bosluk" && !plate ? [] : ds.filter((d) => !sift.bolge || d.region === sift.bolge).map(pinOf)), [ds, show.id, plate, sift.bolge])
  const rise = useCallback((p) => { const v = by.get(p)[show.id] ?? 0; return show.id === "buyume" ? Math.max(0, v) / 0.4 : v / top }, [by, show.id, top])
  const tags = useMemo(() => (own || sift.bolge ? undefined : places.filter((p) => p[show.id] > 0).sort((a, b) => b[show.id] - a[show.id]).slice(0, 7).map((p) => ({ plate: p.plate, text: show.f(p[show.id]) }))), [places, show, own, sift.bolge])
  const fill = (p) => { const x = by.get(p), v = x[show.id]; if (show.id === "buyume") return v == null ? "var(--fr-m0)" : v >= 0 ? mix("var(--fv-pos)", v / 0.3) : mix("var(--fv-neg)", -v / 0.12); if (show.id === "kayip") return v ? mix("var(--fv-neg)", v / top) : "var(--fr-m0)"; if (show.id === "bosluk") return v ? mix("var(--fr-p1)", v / top) : "var(--fr-m0)"; return shade((v ?? 0) / top) }
  return (
    <div className="fw-iki" style={{ "--yan": "23rem" }}>
      <Card light="ag-harita" className="ag-kutu"><div className="ag-sahne"><Turkey fill={fill} rise={rise} tags={tags} picked={own ? ds[0]?.plate : plate} region={sift.bolge} pins={pins} onProvince={own ? undefined : pick(plate)} onPin={(id) => go(`bayiler/${id}`)} onBack={() => setQuery({ il: null, bolge: null })} tip={(p) => { const x = by.get(p); return x.empty ? `${x.name}: bayi yok, ${num(x.gap)} işletme bekliyor` : `${x.name}: ${x[show.id] == null ? "yeni" : show.f(x[show.id])}, ${num(x.dealers.length)} bayi` }} legend={["abonelik", "ciro"].includes(show.id) ? ["Az", "Çok", 0] : undefined} />{pins.length > 0 && <PinKey />}</div>{!own && <RegionStrip {...{ sift, show, places }} />}</Card>
      <Side {...{ sift, show, places, plate, own }} />
    </div>
  )
}
/** Haritanın altında bölgeler: bir bakışta karşılaştır, basınca haritada yaklaş */
function RegionStrip({ sift, show, places }) {
  const list = REGIONS.map((r) => { const here = places.filter((p) => p.region === r), add = (f) => here.reduce((s, p) => s + (f(p) ?? 0), 0), was = add((p) => p.list.reduce((s, d) => s + d.was, 0)), growth = was ? add((p) => p.live) / was - 1 : null; return { r, growth, n: add((p) => p.list.length), v: show.id === "buyume" ? growth : add((p) => p[show.id]) } }), top = Math.max(1e-9, ...list.map((x) => Math.abs(x.v ?? 0))), bad = show.id === "kayip"
  return <div className="ag-yedi" role="group" aria-label="Bölgeler" data-light="bolgeler">{list.map((x) => <button key={x.r} type="button" aria-pressed={sift.bolge === x.r} onClick={() => setQuery({ bolge: sift.bolge === x.r ? null : x.r, il: null })}><small>{x.r}</small><b>{x.v == null ? "–" : show.f(x.v)}</b><Fill v={Math.abs(x.v ?? 0) / top} tone={bad || x.v < 0 ? "var(--fv-neg)" : show.id === "buyume" ? "var(--fv-pos)" : show.id === "bosluk" ? "var(--fr-p1)" : undefined} /><span>{num(x.n)} bayi{show.id !== "buyume" && <Up v={x.growth} d={0} />}</span></button>)}</div>
}
/** Bütün ağ tek sahnede: il seçilince kartı sahnenin sağında açılır, levha sola yaklaşır */
function Deep({ sift, show, places, plate, query, own }) {
  const p = !own && plate && places.find((x) => x.plate === plate)
  return <Card className="ag-kutu"><Kabartma metric={show.id === "bosluk" ? "abonelik" : show.id} region={!own && REGIONS.includes(sift.bolge) ? sift.bolge : null} plate={own ? null : plate} query={query}>{p ? <aside className="ag-yan"><Province p={p} /></aside> : <div className="ag-ara"><Bar sift={sift} find="Bayi ya da il ara" hits={hitsOf(["il", "bayi"])} picks={[]} /></div>}</Kabartma></Card>
}
/** Sağ liste: iller sıralı; il seçilince o ilin bayileri, pazarı ve adayları */
function Side({ sift, show, places, plate, own }) {
  const [tab, setTab] = useState("dolu"), ok = finder(sift.q), p = plate && places.find((x) => x.plate === plate)
  if (own) return <Card name="Bölgemdeki bayi"><div className="fw-govde">{places.flatMap((x) => x.list).map((d) => <Place key={d.id} d={d} />)}</div></Card>
  if (p) return <Province p={p} />
  const empty = tab === "bos", list = places.filter((x) => x.empty === empty && (!sift.bolge || x.region === sift.bolge) && ok(x.name, x.region, ...x.list.map((d) => d.name))), v = (x) => (empty ? x.gap : x[show.id]), rows = [...list].sort((a, b) => (v(b) ?? -9) - (v(a) ?? -9)), top = Math.max(1e-9, ...rows.map((x) => Math.abs(v(x) ?? 0)))
  return (
    <Card light="ag-liste" name={empty ? "Bayi olmayan iller" : "İller"} side={<Segmented size="sm" label="Liste" value={tab} onChange={setTab} options={[{ id: "dolu", label: `Bayili ${places.filter((x) => !x.empty).length}` }, { id: "bos", label: `Boş ${places.filter((x) => x.empty).length}` }]} />}>
      <div className="fw-govde">{rows.length ? <ul className="fw-sira" style={{ "--k": "auto minmax(0,1fr) 4.75rem" }}>{rows.map((x) => <li key={x.plate}><button type="button" onClick={() => setQuery({ il: x.plate })}><Silhouette plate={x.plate} s={32} tone={empty ? "var(--fr-p1)" : undefined} /><span className="fw-adc"><b>{x.name}</b><Fill v={Math.abs(v(x) ?? 0) / top} tone={empty ? "var(--fr-p1)" : show.id === "buyume" ? ((v(x) ?? 0) < 0 ? "var(--fv-neg)" : "var(--fv-pos)") : show.id === "kayip" ? "var(--fv-neg)" : undefined} /></span><em>{v(x) == null ? "–" : (empty ? num : show.f)(v(x))}<small>{empty ? `${money(x.worth)} yıllık` : `${num(x.dealers.length)} bayi`}</small></em></button></li>)}</ul> : <None onClear={sift.clear} />}</div>
    </Card>
  )
}
const Place = ({ d }) => <div className="ag-bayi"><Dealer d={d} sub={<><Stars tier={d.tier} /> {d.owner}</>} /><em>{num(d.live)}<small><Up v={d.growth} d={0} /></small></em></div>
function Province({ p }) {
  const wait = useSel(candidatesFor, p.plate), reach = p.biz + p.gap
  return (
    <Card light={`il-kart-${p.plate}`} name={<span className="fw-baslik"><Silhouette plate={p.plate} s={38} /><span>{p.name}<small className="ty-3 ag-alt">{p.region}</small></span></span>} side={<More onClick={() => setQuery({ il: null })}>Bütün iller</More>}>
      <div className="fw-govde">
        <div className="ag-uc"><div><label>Abonelik</label><Big>{num(p.live)}</Big><Up v={p.buyume} d={0} /></div><div><label>Tahsilat, 30 gün</label><Big>{money(p.ciro)}</Big></div><div><label>Pazar payı</label><Big>{pct(p.biz / Math.max(1, reach))}</Big></div></div>
        <div className="ag-pazar" data-tip={`Ulaşılabilir ${num(reach)} işletmenin ${num(p.biz)} tanesi bizde`}><Fill v={p.biz / Math.max(1, reach)} /><small>{p.gap ? `${num(p.gap)} işletme daha alınabilir, yıllık ${money(p.worth)}` : "Ulaşılabilir pazar dolu"}</small></div>
        {p.list.length > 0 && <h4 className="ag-h">Bayiler</h4>}{[...p.list].sort((a, b) => b.live - a.live).map((d) => <Place key={d.id} d={d} />)}
        {wait.length > 0 && <><h4 className="ag-h">Bekleyen adaylar</h4><ul className="fw-sira" style={{ "--k": "minmax(0,1fr) auto" }}>{wait.map((c) => <li key={c.id}><button type="button" onClick={() => go(`adaylar/${c.id}`)}><Person name={c.name} sub={`${c.stageName}, ${c.years} yıl deneyim`} s={32} /><em>{c.fit.score}<small>uyum</small></em></button></li>)}</ul></>}
        {p.empty && !wait.length && <p className="fw-bos">Bu ile henüz başvuran yok</p>}{p.empty && <Button kind="soft" onClick={() => go("adaylar", { gorunum: "harita", il: p.plate })}>Adaylarda aç</Button>}
      </div>
    </Card>
  )
}
function Regions({ sift, places }) {
  const rows = useSel(board, "bayi", 90), ds = useSel(dealers), by = new Map(ds.map((d) => [d.id, d])), ok = finder(sift.q)
  const list = REGIONS.filter((r) => !sift.bolge || r === sift.bolge).map((r) => { const xs = rows.filter((x) => by.get(x.id)?.region === r), here = places.filter((p) => p.region === r), sum = (k) => xs.reduce((s, x) => s + (x[k] ?? 0), 0), n = xs.reduce((s, x) => s + x.breathN, 0), best = [...xs].sort((a, b) => b.rev - a.rev)[0]; return { r, n: here.reduce((s, p) => s + p.dealers.length, 0), live: sum("live"), growth: sum("was") ? sum("live") / sum("was") - 1 : null, rev: sum("rev"), revGrowth: sum("revWas") ? sum("rev") / sum("revWas") - 1 : null, breath: n ? xs.reduce((s, x) => s + (x.breath ?? 0) * x.breathN, 0) / n : null, empty: here.filter((p) => p.empty).length, worth: here.reduce((s, p) => s + p.worth, 0), best: best && by.get(best.id), here } }).filter((x) => ok(x.r, ...x.here.map((p) => p.name))).sort((a, b) => b.rev - a.rev)
  const top = Math.max(1, ...places.map((p) => p.live))
  return list.length ? <div className="ag-bolgeler">{list.map((x) => <RegionCard key={x.r} x={x} top={top} />)}</div> : <Card><None onClear={sift.clear} /></Card>
}
function RegionCard({ x, top }) {
  const fl = useSel(flow, { region: x.r }), by = new Map(x.here.map((p) => [p.plate, p]))
  return (
    <Card light={`bolge-${x.r}`} className="ag-bolge" name={x.r} side={<More onClick={() => setQuery({ gorunum: "harita", bolge: x.r, il: null })}>Haritada aç</More>}>
      <div className="ag-bolge-ic">
        <RegionShape region={x.r} fill={(p) => shade(by.get(p).live / top)} tip={(p) => `${by.get(p).name}: ${by.get(p).empty ? "bayi yok" : `${num(by.get(p).live)} abonelik`}`} onPick={(p) => setQuery({ gorunum: "harita", il: p })} />
        <div className="ag-uc"><div><label>Tahsilat, 90 gün</label><Big>{money(x.rev)}</Big><Up v={x.revGrowth} d={0} /></div><div><label>Abonelik</label><Big>{num(x.live)}</Big><Up v={x.growth} d={0} /></div><div><label>Yenileme</label><Big>{x.breath == null ? "–" : pct(x.breath)}</Big></div></div>
        <div className="ag-seyir"><Trend data={fl.slice(-13).map((m) => m.live)} w={120} h={30} tone="var(--fv-cast)" fill /><span>{num(x.n)} bayi<small>{x.empty ? `${num(x.empty)} il boş, yıllık ${money(x.worth)}` : "boş il yok"}</small></span></div>
        {x.best && <div className="ag-bayi"><Dealer d={x.best} sub="Bölgenin birincisi" /><em>{num(x.best.live)}<small>abonelik</small></em></div>}
      </div>
    </Card>
  )
}
