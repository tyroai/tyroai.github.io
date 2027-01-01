// Bayiler: Liste çok bayiyi hızlı taratır, Kartlar dükkânı tanıtır, Harita yeri gösterir. Hepsi aynı arama ve süzgeci kullanır.
import { useCallback, useMemo, useState } from "react"
import { Face, go, money, num, pct, rel, Select, usePhone, useRoute } from "@tyro/ui"
import { person } from "@tyro/world/people.js"
import { dateOf, dealers, flow, MOODS, openDealer, provinces, setQuery, TIERS, useSel, view } from "@/state/index.js"
import { Bar, Card, Dealer, Export, finder, hitsOf, Key, Mood, None, Page, Pills, PRODUCT_PICK, REGION_PICK, Score, Stars, Table, Up, useLook, useSift } from "@/look/parts.jsx"
import { Bar as Fill, Trend } from "@/look/charts.jsx"
import { Storefront } from "@/look/marks.jsx"
import { shade, Turkey } from "@/look/Turkey.jsx"
import { DEALERS } from "@/data/world.js"
import { pinOf } from "./Overview.jsx"
import "./Dealers.css"

const LOOKS = [{ id: "liste", label: "Liste" }, { id: "kartlar", label: "Kartlar" }, { id: "harita", label: "Harita" }]
const REPS = [...new Set(DEALERS.map((d) => d.rep))].map((id) => ({ id, label: person(id).name }))
const HINT = { parlak: "Puanı 74 ve üstü", dengeli: "Puanı 48 ile 74 arası", sonuyor: "Puanı 48 altında ya da satışıyla yenilemesi düşüyor", tomurcuk: "İlk yenilemesi henüz gelmedi" }, TONE = { parlak: "var(--fv-pos)", dengeli: "var(--fv-bar)", sonuyor: "var(--fv-neg)", tomurcuk: "var(--fr-new)" }
const SORTS = [{ id: "ciro", label: "Tahsilata göre", by: (a, b) => b.rev30 - a.rev30 }, { id: "puan", label: "Puana göre", by: (a, b) => b.score - a.score }, { id: "buyume", label: "Büyümeye göre", by: (a, b) => (b.growth ?? -9) - (a.growth ?? -9) }, { id: "ziyaret", label: "Ziyareti gecikene göre", by: (a, b) => (b.seen ?? -1) - (a.seen ?? -1) }, { id: "ad", label: "Ada göre", by: (a, b) => a.name.localeCompare(b.name, "tr") }]
const TIER_PICK = { key: "kademe", label: "Kademe", all: "Bütün kademeler", options: TIERS.map((t) => t.id) }

/** Son 12 ayın abonelik seyri */
export const Line = ({ id, w = 84, h = 26 }) => { const f = useSel(flow, useMemo(() => ({ dealer: id }), [id])); return <Trend data={f.slice(-13).map((m) => m.live)} w={w} h={h} /> }
export function Dealers() {
  const sift = useSift(), { query } = useRoute("genel"), [look, setLook] = useLook("bayiler", LOOKS), all = useSel(dealers), ok = finder(sift.q), sort = SORTS.find((s) => s.id === query.sira) ?? SORTS[0], pkg = PRODUCT_PICK.options.findIndex((p) => p.id === sift.urun)
  const base = all.filter((d) => (!sift.bolge || d.region === sift.bolge) && (!sift.satisci || d.rep === sift.satisci) && (!sift.kademe || d.tier === sift.kademe) && (pkg < 0 || d.mix[pkg] > 0) && ok(d.name, d.city, d.district, d.owner, d.repName)), list = base.filter((d) => !sift.durum || d.mood === sift.durum).sort((a, b) => sort.by(a, b) || b.live - a.live)
  const View = { liste: List, kartlar: Cards, harita: Places }[look]
  return (
    <Page name="Bayiler" sub={`${num(list.length)} bayi, ${num(list.reduce((s, d) => s + d.live, 0))} abonelik`} looks={LOOKS} look={look} onLook={setLook}
      acts={<Export file="Bayiler" rows={list} columns={[{ title: "Bayi", key: "name", width: 20 }, { title: "İl", key: "city", width: 14 }, { title: "Bölge", key: "region", width: 18 }, { title: "Sahibi", key: "owner", width: 22 }, { title: "Kademe", key: "tier" }, { title: "Durum", get: (d) => MOODS[d.mood].label, key: "m" }, { title: "Abonelik", key: "live" }, { title: "Büyüme", key: "growth", format: "0.0%" }, { title: "Tahsilat, 30 gün", key: "rev30", format: "#,##0" }, { title: "Yenileme", key: "breath", format: "0.0%" }, { title: "Puan", key: "score" }, { title: "Satışçı", key: "repName", width: 20 }, { title: "Telefon", key: "phone", width: 20 }, { title: "E-posta", key: "mail", width: 30 }]} />}
      bar={<div className="by-ust"><Bar sift={sift} find="Bayi, il, sahip ara" hits={hitsOf(["bayi", "il"])} picks={[REGION_PICK, TIER_PICK, { key: "satisci", label: "Satışçı", all: "Bütün satışçılar", options: REPS }, PRODUCT_PICK]}>{look !== "liste" && <Select label="Sırala" options={SORTS} value={sort.id} onChange={(v) => setQuery({ sira: v })} />}</Bar>
        <Pills label="Bayinin durumu" value={sift.durum} onPick={(v) => sift.set({ durum: v })} items={Object.keys(MOODS).map((m) => ({ id: m, label: MOODS[m].label, tip: HINT[m], tone: TONE[m], n: base.filter((d) => d.mood === m).length }))} /></div>}>
      {list.length ? <View {...{ list, sift }} /> : <Card><None onClear={sift.clear} /></Card>}
    </Page>
  )
}
function List({ list }) {
  const top = Math.max(...list.map((d) => d.rev30), 1)
  const columns = [
    { key: "name", title: "Bayi", width: "17%", render: (d) => <Dealer d={d} link={false} /> },
    { key: "mood", title: "Durum", width: "10%", get: (d) => d.score, render: (d) => <Mood m={d.mood} /> },
    { key: "tier", title: "Kademe", width: "7%", get: (d) => TIERS.findIndex((t) => t.id === d.tier), render: (d) => <Stars tier={d.tier} /> },
    { key: "rev30", title: "Tahsilat, 30 gün", right: true, width: "15%", render: (d) => <span className="by-para"><Fill v={d.rev30 / top} /><b>{money(d.rev30)}</b></span>, total: (xs) => money(xs.reduce((s, d) => s + d.rev30, 0)) },
    { key: "live", title: "Abonelik", right: true, width: "8%", render: (d) => num(d.live), total: (xs) => num(xs.reduce((s, d) => s + d.live, 0)) },
    { key: "growth", title: "Üç ayda", right: true, width: "14%", tip: "Son 12 ayın seyri ve üç aylık değişim", render: (d) => <span className="by-seyir"><Line id={d.id} w={70} h={24} />{d.growth == null ? <small className="ty-3">yeni</small> : <Up v={d.growth} d={0} />}</span> },
    { key: "breath", title: "Yenileme", right: true, width: "8%", render: (d) => (d.breath == null ? "–" : pct(d.breath)) },
    { key: "score", title: "Puan", width: "9%", render: (d) => (d.live ? <Score v={d.score} /> : "–") },
    { key: "seen", title: "Son ziyaret", width: "12%", render: (d) => <span className="by-kim"><Face name={d.repName} size={24} tip={d.repName} />{d.seen == null ? <span className="ty-3">yok</span> : <span data-gec={d.seen > 60 || undefined}>{rel(dateOf(-d.seen))}</span>}</span> },
  ]
  return <Card light="liste"><Table label="Bayiler" min={64} rows={list} columns={columns} sortBy={["rev30", -1]} onPick={(d) => openDealer(d.id)} /><footer className="fv-foot"><span>{num(list.length)} bayi</span><span>Satıra basınca bayinin sayfası açılır</span></footer></Card>
}
function Cards({ list }) {
  const step = usePhone() ? 12 : 48, [n, more] = useState(step)
  return <div className="by-kartlar" data-light="kartlar">{list.slice(0, n).map((d) => (
    <button key={d.id} type="button" className="by-kart" onClick={() => openDealer(d.id)} data-light={`kart-${d.id}`}>
      <span className="by-vitrin"><Storefront d={d} h={104} /></span>
      <span className="by-kart-ad"><b>{d.name}</b><Mood m={d.mood} /></span>
      <span className="by-kart-alt"><Stars tier={d.tier} />{d.city === d.name ? d.region : d.city}</span>
      <span className="by-uc"><span><b>{money(d.rev30)}</b><small>30 gün</small></span><span><b>{num(d.live)}</b><small>abonelik</small></span><span><b>{d.breath == null ? "–" : pct(d.breath)}</b><small>yenileme</small></span></span>
      <span className="by-kart-son"><Line id={d.id} w={92} h={24} />{d.growth == null ? <small>yeni bayi</small> : <Up v={d.growth} d={0} />}</span>
    </button>))}{list.length > n && <button type="button" className="fw-daha by-daha" onClick={() => more(n + step)}>{num(list.length - n)} bayi daha</button>}</div>
}
function Places({ list, sift }) {
  const ps = useSel(provinces), by = useMemo(() => new Map(ps.map((p) => [p.plate, p])), [ps]), top = Math.max(1, ...ps.map((p) => p.live)), { query } = useRoute("genel"), plate = +query.il || null, [hot, setHot] = useState(null), own = view.use((v) => v.dealer)
  const rise = useCallback((p) => by.get(p).live / top, [by, top]), tags = useMemo(() => [...ps].filter((p) => p.live).sort((a, b) => b.live - a.live).slice(0, 7).map((p) => ({ plate: p.plate, text: num(p.live) })), [ps])
  const here = plate ? list.filter((d) => d.plate === plate) : list, pins = useMemo(() => list.map(pinOf), [list]), max = Math.max(1, ...here.map((d) => d.rev30))
  return (
    <div className="fw-iki" style={{ "--yan": "24rem" }}>
      <Card light="harita" className="ag-kutu"><Turkey fill={(p) => shade(by.get(p).live / top)} rise={rise} tags={sift.bolge ? undefined : tags} picked={plate} region={sift.bolge} pins={pins} pinned={hot} onProvince={own ? undefined : (p) => setQuery({ il: plate === p ? null : p })} onPin={openDealer} onBack={() => setQuery({ il: null, bolge: null })} tip={(p) => `${by.get(p).name}: ${by.get(p).empty ? "bayi yok" : `${num(by.get(p).dealers.length)} bayi, ${num(by.get(p).live)} abonelik`}`} /><PinKey /></Card>
      <Card name={plate ? by.get(plate).name : "Bayiler"} side={<span className="ty-3 ty-s">{num(here.length)} bayi</span>}>
        <div className="fw-govde" onMouseLeave={() => setHot(null)}>{here.length ? <ul className="fw-sira" style={{ "--k": "minmax(0,1.1fr) minmax(3rem,1fr) 4.5rem" }}>{here.map((d) => <li key={d.id} onMouseEnter={() => setHot(d.id)}><button type="button" onClick={() => openDealer(d.id)}><Dealer d={d} link={false} /><Fill v={d.rev30 / max} /><em>{money(d.rev30)}<small><Up v={d.growth} d={0} /></small></em></button></li>)}</ul> : <p className="fw-bos">Bu ilde süzgece uyan bayi yok</p>}</div>
        {plate && !here.length && <footer className="fv-foot"><span /><button type="button" className="fv-more" onClick={() => go("ag", { il: plate })}>Ağ'da aç</button></footer>}
      </Card>
    </div>
  )
}
/** İğne renkleri ne söyler */
export const PinKey = () => <div className="by-lej"><Key items={[["Güçlü, dengeli", "nokta", "var(--fv-cast)"], ["İlgi ister", "nokta", "var(--ty-ink)"], ["Yeni", "nokta", "var(--fr-new)"]]} /></div>
