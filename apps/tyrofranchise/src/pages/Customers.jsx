// Müşteriler: Liste arar ve yanında kartını açar, Sektörler paranın nereden geldiğini gösterir, Cihazlar sahadaki parkı izler.
import { useMemo } from "react"
import { Button, day, go, money, num, pct, toast, useRoomy, useRoute } from "@tyro/ui"
import { CUST, customer, customers, DEVICE, devices, LINKS, MODELS, PACKAGES, park, remind, sectors, setQuery, SIZES, subscriptions, TYPES, useSel } from "@/state/index.js"
import { Avatar, Bar, Big, Card, Cust, Export, finder, hitsOf, None, Page, Pills, PRODUCT_PICK, REGION_PICK, State, Table, useDealerPick, useLook, useSift } from "@/look/parts.jsx"
import { Bar as Fill } from "@/look/charts.jsx"
import { Tile } from "@/look/marks.jsx"
import { CState, CUST_EXPORT, customerColumns, dueText } from "@/look/tables.jsx"
import { InfoCard, SubRow } from "./CustomerPage.jsx"
import "./Customers.css"

const LOOKS = [{ id: "liste", label: "Liste" }, { id: "sektorler", label: "Sektörler" }, { id: "cihazlar", label: "Cihazlar" }]
const TYPE_PICK = { key: "sektor", label: "Sektör", all: "Bütün sektörler", options: TYPES.map((t) => ({ id: t.id, label: t.name })) }, SIZE_PICK = { key: "boy", label: "Büyüklük", all: "Her büyüklük", options: SIZES }
const PILL = { gecikti: "var(--fv-neg)", yakin: "var(--fv-warn)", sessiz: "var(--ty-ink-3)", yeni: "var(--fr-new)", aktif: "var(--fv-pos)", kayip: "var(--ty-line-2)", calisiyor: "var(--fv-pos)", kapali: "var(--ty-line-2)" }

export function Customers() {
  const sift = useSift(), { query } = useRoute("genel"), [look, setLook] = useLook("musteriler", LOOKS), picks = [REGION_PICK, useDealerPick(), TYPE_PICK, PRODUCT_PICK, SIZE_PICK], all = useSel(customers), ok = finder(sift.q), View = { liste: List, sektorler: Sectors, cihazlar: Devices }[look]
  const type = TYPES.find((t) => t.id === sift.sektor)?.name, pkg = PACKAGES.findIndex((p) => p.id === sift.urun), miss = PACKAGES.findIndex((p) => p.id === query.eksik)
  const base = useMemo(() => all.filter((c) => (!sift.bolge || c.region === sift.bolge) && (!sift.bayi || c.dealer === sift.bayi) && (!type || c.type === type) && (pkg < 0 || c.pkgs.includes(pkg)) && (miss < 0 || (c.live && !c.pkgs.includes(miss))) && (!sift.boy || c.size === sift.boy) && ok(c.name, c.type, c.dealerName, c.city)), [all, sift.bolge, sift.bayi, type, pkg, miss, sift.boy, sift.q]), list = useMemo(() => base.filter((c) => (sift.durum && CUST[sift.durum] ? c.state === sift.durum : c.live)), [base, sift.durum]) // eslint-disable-line
  return (
    <Page name="Müşteriler" sub={`${num(list.length)} müşteri, yıllık ${money(list.reduce((s, c) => s + c.arr, 0))}`} looks={LOOKS} look={look} onLook={(l) => setLook(l, { durum: null })}
      acts={look !== "cihazlar" && <Export file="Müşteriler" rows={list} columns={CUST_EXPORT} />}
      bar={<div className="by-ust"><Bar sift={sift} find="Müşteri, bayi, il ara" hits={hitsOf(["musteri", "bayi"])} picks={look === "cihazlar" ? picks.slice(0, 2) : look === "sektorler" ? [picks[0], picks[1], picks[3]] : picks} />{miss >= 0 && look === "liste" && <span className="fv-only"><Tile i={miss} s={20} /><span>{PACKAGES[miss].name} kullanmayanlar</span><button type="button" aria-label="Kaldır" onClick={() => setQuery({ eksik: null })}>×</button></span>}
        {look === "liste" && <Pills label="Müşterinin durumu" value={sift.durum} onPick={(v) => sift.set({ durum: v })} items={Object.keys(CUST).map((k) => ({ id: k, label: CUST[k].label, tone: PILL[k], n: base.filter((c) => c.state === k).length })).filter((x) => x.n)} />}</div>}>
      <View {...{ list, sift, query, ok }} />
    </Page>
  )
}
function List({ list, sift, query }) {
  const roomy = useRoomy(), on = roomy ? customer(query.sec) ?? list[0] : null, open = (c) => (roomy ? (query.sec === c.id ? go(`musteriler/${c.id}`) : setQuery({ sec: c.id })) : go(`musteriler/${c.id}`))
  if (!list.length) return <Card><None onClear={() => { sift.clear(); setQuery({ eksik: null }) }} /></Card>
  return (
    <div className="fr-iki" style={{ "--yan": "21.5rem" }}>
      <Card light="liste"><Table label="Müşteriler" min={42} rows={list} columns={customerColumns({ tight: true })} sortBy={["arr", -1]} picked={on?.id} onPick={open} /></Card>
      {on && <Peek key={on.id} c={on} />}
    </div>
  )
}
/** Yan kart: seçilen müşterinin özeti, aboneliği ve iletişimi */
function Peek({ c }) {
  const subs = useSel(subscriptions, c.id), live = subs.filter((s) => s.live), due = live.filter((s) => s.due <= 30)
  return (
    <Card light="yan-kart" className="mu-yan">
      <header className="mu-yan-bas"><Avatar name={c.name} s={52} big={c.big} /><div><h3>{c.name}</h3><p>{c.type}, {c.city}</p><CState s={c.state} /></div></header>
      <div className="ag-uc mu-uc"><div><label>Yıllık değer</label><Big>{money(c.arr)}</Big></div><div><label>12 ayda ödenen</label><Big>{money(c.paid12)}</Big></div><div><label>Sıradaki vade</label><Big>{dueText(c.due)}</Big></div></div>
      <div className="fr-govde"><ul className="mu-abo">{(live.length ? live : subs).slice(0, 12).map((s) => <SubRow key={s.id} s={s} />)}</ul><InfoCard id={c.id} /></div>
      <footer className="mu-yan-is">{due.length > 0 && <Button onClick={() => toast(`${c.name}: hatırlatıldı`, { undo: remind(due.map((s) => s.id)) })}>Hatırlat</Button>}<Button kind="ink" onClick={() => go(`musteriler/${c.id}`)}>Müşteri sayfası</Button></footer>
    </Card>
  )
}

// ── Sektörler: satırda sektör, sütunda ürün; koyu hücre o ürünü çok kullananlar ──
function Sectors({ list }) {
  const all = useSel(sectors), { query } = useRoute("genel")
  const rows = useMemo(() => all.map((t) => { const xs = list.filter((c) => c.type === t.name); return { ...t, v: xs.reduce((s, c) => s + c.arr, 0), n: xs.length, risk: xs.reduce((s, c) => s + c.risk, 0), mix: PACKAGES.map((p) => xs.filter((c) => c.pkgs.includes(p.i)).length / Math.max(1, xs.length)) } }).filter((t) => t.v > 0).sort((a, b) => b.v - a.v), [all, list]), on = rows.find((r) => r.id === query.sec) ?? rows[0], top = Math.max(0.01, ...rows.flatMap((r) => r.mix))
  if (!on) return <Card><None /></Card>
  return (
    <div className="fr-iki" style={{ "--yan": "23rem" }}>
      <Card name="Hangi sektör ne kullanıyor?" light="sektorler" side={<span className="ty-3 ty-s">müşterilerin yüzde kaçı, koyu olan çok</span>}>
        <div className="mu-izgara"><table><colgroup><col style={{ width: "15%" }} /><col style={{ width: "22%" }} />{PACKAGES.map((p) => <col key={p.id} />)}</colgroup>
          <thead><tr><th>Sektör</th><th>Yıllık değer</th>{PACKAGES.map((p) => <th key={p.id}><span><Tile i={p.i} s={28} />{p.name}</span></th>)}</tr></thead>
          <tbody>{rows.map((r) => <tr key={r.id} tabIndex={0} aria-selected={r.id === on.id} onClick={() => setQuery({ sec: r.id })} onKeyDown={(e) => e.key === "Enter" && setQuery({ sec: r.id })}><th scope="row">{r.name}</th><td className="para"><span><Fill v={r.v / rows[0].v} />{money(r.v)}</span></td>{r.mix.map((v, i) => <td key={i} className="isi" data-guc={v === Math.max(...r.mix) || undefined} style={{ "--tone": PACKAGES[i].tone, "--k": `${Math.round((v / top) * 52)}%` }} data-tip={`${r.name}, ${PACKAGES[i].name}: ${num(v * r.n)} müşteri`}>{pct(v)}</td>)}</tr>)}</tbody></table></div>
      </Card>
      <Card light="sektor-kart" name={on.name} side={<Button size="sm" onClick={() => go("musteriler", { gorunum: "liste", sektor: on.id })}>Müşterileri aç</Button>}>
        <div className="ag-uc mu-uc"><div><label>Yıllık değer</label><Big>{money(on.v)}</Big></div><div><label>Müşteri</label><Big>{num(on.n)}</Big></div><div><label>30 günde riskte</label><Big>{money(on.risk)}</Big></div></div>
        <div className="fr-govde"><h4 className="ag-h">En değerli müşteriler</h4><ul className="fr-sira" style={{ "--k": "minmax(0,1fr) auto" }}>{list.filter((c) => c.type === on.name).slice(0, 12).map((c) => <li key={c.id}><button type="button" onClick={() => go(`musteriler/${c.id}`)}><Cust c={c} /><em>{money(c.arr)}<small>{num(c.live)} abonelik</small></em></button></li>)}</ul></div>
      </Card>
    </div>
  )
}

// ── Cihazlar ──
function Devices({ sift, ok }) {
  const all = useSel(devices), p = useSel(park), regionOf = useSel(customers), region = useMemo(() => new Map(regionOf.map((c) => [c.id, c.region])), [regionOf])
  const base = useMemo(() => all.filter((d) => (!sift.bayi || d.dealer === sift.bayi) && (!sift.bolge || region.get(d.cust) === sift.bolge) && ok(d.biz, d.serial, d.dealerName, d.city, d.model)), [all, sift.bayi, sift.bolge, sift.q, region]), list = base.filter((d) => (sift.durum && DEVICE[sift.durum] ? d.dev === sift.durum : d.dev !== "kapali")) // eslint-disable-line
  const Split = ({ name, rows }) => { const n = rows.reduce((s, r) => s + r[1], 0) || 1; return <div className="mu-bol"><label>{name}</label><div>{rows.map(([k, v], i) => <i key={k} style={{ flex: v, "--a": 1 - i * 0.5 }} data-tip={`${k}: ${num(v)}`} />)}</div><p>{rows.map(([k, v], i) => <span key={k}><u style={{ "--a": 1 - i * 0.5 }} />{k} <b>{pct(v / n)}</b></span>)}</p></div> }
  const columns = [
    { key: "serial", title: "Seri no", width: "14%", render: (d) => <b className="mu-seri">{d.serial}</b> }, { key: "model", title: "Model", width: "12%" },
    { key: "biz", title: "Müşteri", width: "23%", render: (d) => <Cust c={{ id: d.cust, name: d.biz, big: / Grubu$/.test(d.biz) }} sub={`${d.dealerName}, ${d.city}`} s={30} /> },
    { key: "link", title: "Bağlantı", width: "10%" }, { key: "startDate", title: "Kurulum", width: "11%", get: (d) => d.start, render: (d) => day(d.startDate) }, { key: "due", title: "Süre", width: "11%", right: true, render: (d) => (d.live ? dueText(d.due) : "–") }, { key: "silent", title: "Son veri", width: "9%", right: true, render: (d) => (!d.live ? "–" : d.silent ? `${d.silent} gün` : "bugün") },
    { key: "dev", title: "Durum", width: "13%", get: (d) => DEVICE[d.dev].label, render: (d) => <State t={DEVICE[d.dev].tone}>{DEVICE[d.dev].label}</State> },
  ]
  return (
    <div className="fr-yig">
      <div className="mu-park" data-light="park"><div className="mu-say"><label>Çalışan cihaz</label><strong>{num(p.n)}</strong></div><Split name="Model" rows={MODELS.map((m, i) => [m, p.models[i]])} /><Split name="Bağlantı" rows={LINKS.map((m, i) => [m, p.links[i]])} /><button type="button" className="mu-say" aria-pressed={sift.durum === "sessiz"} onClick={() => sift.set({ durum: sift.durum === "sessiz" ? null : "sessiz" })} data-tip="30 günden uzun süredir veri göndermeyen"><label>Sessiz cihaz</label><strong data-t="uyari">{num(p.quiet)}</strong></button></div>
      <Card name={<Pills label="Cihazın durumu" value={sift.durum} onPick={(v) => sift.set({ durum: v })} items={Object.keys(DEVICE).map((k) => ({ id: k, label: DEVICE[k].label, tone: PILL[k], n: base.filter((d) => d.dev === k).length }))} />} side={<Export file="Cihazlar" rows={list} columns={[{ title: "Seri no", key: "serial", width: 18 }, { title: "Model", key: "model" }, { title: "Müşteri", key: "biz", width: 30 }, { title: "Bayi", key: "dealerName", width: 18 }, { title: "İl", key: "city" }, { title: "Bağlantı", key: "link" }, { title: "Kurulum", key: "startDate" }, { title: "Vade", key: "dueDate" }, { title: "Sessiz gün", key: "silent" }, { title: "Durum", get: (d) => DEVICE[d.dev].label, key: "dv", width: 16 }]} />}>
        {list.length ? <Table dense label="Cihazlar" min={60} rows={list} columns={columns} onPick={(d) => go(`musteriler/${d.cust}`, { sekme: "cihazlar" })} /> : <None onClear={sift.clear} />}
      </Card>
    </div>
  )
}

