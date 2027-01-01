// Franchise ekranlarının ortak parçaları: görünüm, süzgeç, ad hücreleri, durum, aktivite. İskelet kitten gelir (@tyro/ui/look.jsx).
import { useMemo, useRef, useState } from "react"
import FilterHorizontalIcon from "@hugeicons/core-free-icons/FilterHorizontalIcon"
import { day, Face, fold, go, Icon, Pop, rel, Select, usePhone } from "@tyro/ui"
import { finder } from "@tyro/ui/lib/route.js"
import { Table as KitTable, lookOf, State, Up as KitUp } from "@tyro/ui/look.jsx"
import { SiftBar } from "@tyro/ui/work.jsx"
import { REGIONS } from "@tyro/world"
import { candidates, customers, dealers, MOODS, openDealer, PACKAGES, provinces, useSel, view } from "@/state/index.js"
import { Kind, Prod, Shop, Stars, Tile } from "./marks.jsx"
import { Silhouette } from "./Turkey.jsx"
import "./look.css"

export { More, Pills } from "@tyro/ui/work.jsx"
export { finder }
export { useSift } from "@/state/index.js"
export { axis, bend, Big, Card, Export, Goal, Key, marks, None, Page, Rows, Section, State } from "@tyro/ui/look.jsx"
/** Tablo: telefonda yana kaymaz; seçim kutusu ile `tel` kolonları kalır, gerisi satıra basınca açılan ayrıntıda */
export function Table({ tel, ...p }) {
  const phone = usePhone()
  return phone && tel ? <div className="fr-tel"><KitTable {...p} min={undefined} columns={["sec", ...tel].map((k) => p.columns.find((c) => c.key === k)).filter(Boolean).map((c) => ({ ...c, width: /^(name|biz|pkgName|m)$/.test(c.key) ? "99%" : "1%" }))} /></div> : <KitTable {...p} />
}
/** Değişim: önceki dönemi yoksa "yeni" yazar */
export const Up = (p) => (p.v == null ? <span className="fv-ok" data-t="0">yeni</span> : <KitUp {...p} />)
export const useLook = lookOf(view, "genel")
/** Süzgeç satırı: picks (en çok üç) açıkta, more "Daha fazla süzgeç" açılırında; açılırdan seçilen satıra çıkar ki neyin süzdüğü görünsün */
export const Bar = ({ sift, picks = [], more = [], children, ...p }) => <SiftBar sift={sift} picks={[...picks, ...more.filter((m) => sift[m.key])]} {...p}><MorePicks sift={sift} list={more.filter((m) => !sift[m.key])} label={picks.length ? "Daha fazla süzgeç" : "Süzgeç"} />{children}</SiftBar>
function MorePicks({ sift, list, label }) {
  const [open, show] = useState(false), ref = useRef(null)
  return list.length > 0 && <><button ref={ref} type="button" className="ty-btn ty-pick" data-kind="ghost" aria-haspopup="dialog" aria-expanded={open} onClick={() => show((v) => !v)}><Icon of={FilterHorizontalIcon} size={15} />{label}</button>
    <Pop anchor={ref} open={open} onClose={() => show(false)} pad label={label}><div className="fr-dahasuz">{list.map((m) => <label key={m.key}><span>{m.label}</span><Select kind="soft" label={m.label} all={m.all} options={m.options} value={null} onChange={(v) => sift.set({ [m.key]: v })} /></label>)}</div></Pop></>
}
export const signed = (f) => (v) => `${v > 0 ? "+" : v < 0 ? "−" : ""}${f(Math.abs(v))}`

const cut = (list, n) => list.slice(0, n)
/** Her yerden bulunur: bayi, müşteri, ürün, il, aday */
export function hitsOf(kinds = ["bayi", "musteri", "urun", "il", "aday"]) {
  return (t) => {
    const ok = finder(t), out = []
    if (kinds.includes("bayi")) out.push(...cut(dealers().filter((d) => ok(d.name, d.city, d.district, d.owner)), 5).map((d) => ({ id: d.id, label: d.name, kind: `bayi, ${d.city}`, mark: <Shop m={d.mood} front={d.front} s={24} />, run: () => openDealer(d.id) })))
    if (kinds.includes("urun")) out.push(...PACKAGES.filter((p) => ok(p.name)).map((p) => ({ id: p.id, label: p.name, kind: "ürün", mark: <Tile i={p.i} s={24} />, run: () => go(`urunler/${p.id}`) })))
    if (kinds.includes("musteri") && t.trim().length > 1) out.push(...cut(customers().filter((c) => ok(c.name, c.dealerName)), 4).map((c) => ({ id: c.id, label: c.name, kind: "müşteri", mark: <Avatar name={c.name} s={24} />, run: () => go(`musteriler/${c.id}`) })))
    if (kinds.includes("il")) out.push(...cut(provinces().filter((p) => ok(p.name)), 2).map((p) => ({ id: `il-${p.plate}`, label: p.name, kind: p.empty ? "il, bayi yok" : `il, ${p.dealers.length} bayi`, mark: <Silhouette plate={p.plate} s={24} />, run: () => go("ag", { il: p.plate }) })))
    if (kinds.includes("aday")) out.push(...cut(candidates().filter((c) => ok(c.name)), 3).map((c) => ({ id: c.id, label: c.name, kind: `aday, ${c.city}`, mark: <Face name={c.name} size={24} />, run: () => go(`adaylar/${c.id}`) })))
    const q = fold(t.trim()), rank = (o) => { const n = fold(o.label); return n === q ? 0 : n.startsWith(q) ? 1 : 2 } // adı birebir tutan üste çıkar
    return cut(out.sort((a, b) => rank(a) - rank(b)), 9)
  }
}
export const REGION_PICK = { key: "bolge", label: "Bölge", all: "Bütün bölgeler", options: REGIONS }
export const PRODUCT_PICK = { key: "urun", label: "Ürün", all: "Bütün ürünler", options: PACKAGES.map((p) => ({ id: p.id, label: p.name })) }
export const useDealerPick = () => { const list = useSel(dealers); return useMemo(() => ({ key: "bayi", label: "Bayi", all: "Bütün bayiler", options: [...list].sort((a, b) => a.name.localeCompare(b.name, "tr")).map((d) => ({ id: d.id, label: d.name, hint: d.city === d.name ? undefined : d.city })) }), [list]) }
// ── Ad hücreleri ──
export const Mood = ({ m }) => <State t={MOODS[m].tone}>{MOODS[m].label}</State>
export const Dealer = ({ d, s = 34, sub, link = true }) => { const inner = <><Shop m={d.mood} front={d.front} s={s} /><span><b>{d.name}</b><small>{sub ?? (d.city === d.name ? d.region : d.city)}</small></span></>; return link ? <button type="button" className="fw-kim" onClick={(e) => { e.stopPropagation(); openDealer(d.id) }}>{inner}</button> : <span className="fw-kim">{inner}</span> }
const INKS = ["#0077b6", "#c98500", "#6552c9", "#0d8a6a", "#c9522b", "#a83268"]
/** İşletme simgesi: baş harfleri, sabit rengiyle */
export const Avatar = ({ name, s = 32, big }) => { const w = name.replace(/ Grubu$/, "").split(" "), h = [...name].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7); return <i className="fw-pul fr-harf" style={{ "--tone": INKS[h % INKS.length], width: s, height: s, borderRadius: big ? "28%" : "50%", fontSize: Math.max(12, s * 0.36) }}>{(w[0][0] + (w[1]?.[0] ?? "")).toLocaleUpperCase("tr")}</i> }
export const Cust = ({ c, s = 32, sub, link }) => { const inner = <><Avatar name={c.name} s={s} big={c.big} /><span><b>{c.name}</b><small>{sub ?? c.dealerName}</small></span></>; return link ? <button type="button" className="fw-kim" onClick={(e) => { e.stopPropagation(); go(`musteriler/${c.id}`) }}>{inner}</button> : <span className="fw-kim">{inner}</span> }
export const Person = ({ name, sub, s = 32 }) => <span className="fw-kim"><Face name={name} size={s} tip={false} /><span><b>{name}</b>{sub && <small>{sub}</small>}</span></span>
export const Score = ({ v }) => <span className="fr-puan" style={{ "--v": v, "--tone": v >= 74 ? "var(--fv-pos)" : v < 48 ? "var(--fv-neg)" : "var(--fv-bar)" }} data-tip={`${v} / 100 puan`}>{v}<i /></span>
/** Konunun simgesi: sıralama satırlarında */
export function Mark({ by, r, s = 34 }) {
  if (by === "urun") return <Tile i={r.k} s={s} />
  if (by === "il") return <Silhouette plate={r.plate} s={s} />
  if (by === "satisci") return <Face name={r.name} size={s} tip={false} />
  if (by === "musteri") return <Avatar name={r.name} s={s} big={/Grubu$/.test(r.name)} />
  if (by === "sektor") return <Avatar name={r.name} s={s} big />
  const d = dealers().find((x) => x.id === r.id); return <Shop m={d?.mood} front={d?.front} s={s} />
}
/** Konunun sayfasını açar */
export const openRow = (by, r) => ({ bayi: () => openDealer(r.id), urun: () => go(`urunler/${r.id}`), musteri: () => go(`musteriler/${r.id}`), il: () => go("ag", { il: r.plate }), satisci: () => go("bayiler", { satisci: r.id }), sektor: () => go("musteriler", { sektor: r.id }) })[by]?.()

/** Aktivite satırları: dealer ise satır bayinin sayfasını açar */
export const Feed = ({ items, dealer = true }) => items.length ? <ul className="fr-olay">{items.map((a) => { const row = <><Kind t={a.kind} /><span><b>{dealer ? a.dealerName : a.label}</b><p>{a.text}</p></span><small data-tip={`${a.whoName}, ${day(a.date)} ${a.hour}`}>{a.day === 0 ? a.hour : rel(a.date)}</small></>; return <li key={a.id}>{dealer ? <button type="button" onClick={() => openDealer(a.dealer)}>{row}</button> : <div>{row}</div>}</li> })}</ul> : <p className="fw-bos">Kayıt yok</p>
export { Kind, Prod, Shop, Stars, Tile, Silhouette }
