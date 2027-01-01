// Franchise ekranlarının ortak parçaları: görünüm, süzgeç, ad hücreleri, durum, aktivite. İskelet kitten gelir (@tyro/ui/look.jsx).
import { useMemo } from "react"
import { Button, day, Face, fold, go, Icon, num, rel, Select, useRoute } from "@tyro/ui"
import Cancel01Icon from "@hugeicons/core-free-icons/Cancel01Icon"
import { lookOf, Search, State, Up as KitUp } from "@tyro/ui/look.jsx"
import { REGIONS } from "@tyro/world"
import { candidates, customers, dealers, MOODS, openDealer, PACKAGES, provinces, setQuery, useSel, view } from "@/state/index.js"
import { Kind, Prod, Shop, Stars, Tile } from "./marks.jsx"
import { Silhouette } from "./Turkey.jsx"
import "./look.css"

export { axis, bend, Big, Card, Export, Goal, Key, marks, None, Page, Rows, State, Table } from "@tyro/ui/look.jsx"
/** Değişim: önceki dönemi yoksa "yeni" yazar */
export const Up = (p) => (p.v == null ? <span className="fv-ok" data-t="0">yeni</span> : <KitUp {...p} />)
export const useLook = lookOf(view, "genel")
export const signed = (f) => (v) => `${v > 0 ? "+" : v < 0 ? "−" : ""}${f(Math.abs(v))}`

// ── Süzgeç: hepsi adreste durur; görünüm değişince kalır, bağlantısı paylaşılır ──
const KEYS = ["q", "bolge", "il", "urun", "durum", "kademe", "satisci", "sektor", "boy", "bayi", "kaynak", "fatura", "tur", "asama", "gec", "gun", "plan", "eksik"]
export function useSift() {
  const { query } = useRoute("genel")
  return useMemo(() => ({ ...query, q: query.q ?? "", set: (patch) => setQuery(Object.fromEntries(Object.entries(patch).map(([k, v]) => [k, v ?? null]))), clear: () => setQuery(Object.fromEntries(KEYS.map((k) => [k, null]))), on: KEYS.some((k) => query[k]) }), [query])
}
/** Metin araması: sözcüklerin hepsi alanlarda geçmeli */
export const finder = (q) => { const ws = fold(q).split(/\s+/).filter(Boolean); return ws.length ? (...fields) => { const t = fold(fields.join(" ")); return ws.every((w) => t.includes(w)) } : () => true }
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
    return cut(out, 9)
  }
}
export const REGION_PICK = { key: "bolge", label: "Bölge", all: "Bütün bölgeler", options: REGIONS }
export const PRODUCT_PICK = { key: "urun", label: "Ürün", all: "Bütün ürünler", options: PACKAGES.map((p) => ({ id: p.id, label: p.name })) }
export const useDealerPick = () => { const list = useSel(dealers); return useMemo(() => ({ key: "bayi", label: "Bayi", all: "Bütün bayiler", options: [...list].sort((a, b) => a.name.localeCompare(b.name, "tr")).map((d) => ({ id: d.id, label: d.name, hint: d.city === d.name ? undefined : d.city })) }), [list]) }
/** Arama ve süzgeç satırı. picks: [{ key, label, all, options }] */
export function Bar({ sift, hits, find = "Ara", picks = [], children, end }) {
  return (
    <div className="fv-bar" data-light="suzgec">
      {find && <Search value={sift.q} onChange={(q) => sift.set({ q: q || null })} hits={hits ?? (() => [])} placeholder={find} />}
      <div className="fv-suz">{picks.map((p) => <Select key={p.key} label={p.label} all={p.all} options={p.options} value={sift[p.key] ?? null} onChange={(v) => sift.set({ [p.key]: v })} />)}{children}{sift.on && <Button kind="ghost" icon={Cancel01Icon} onClick={sift.clear}>Temizle</Button>}<span className="ty-gap" />{end}</div>
    </div>
  )
}
/** Sayılı süzgeç hapları: [{ id, label, n, tone }] */
export const Pills = ({ items, value, onPick, label }) => <div className="fr-hapla" role="group" aria-label={label}>{items.map((x) => <button key={x.id} type="button" className="fv-hap" aria-pressed={value === x.id} data-tip={x.tip} onClick={() => onPick(value === x.id ? null : x.id)}>{x.tone && <i style={{ background: x.tone }} />}{x.label}<b>{num(x.n)}</b></button>)}</div>

// ── Ad hücreleri ──
export const Mood = ({ m }) => <State t={MOODS[m].tone}>{MOODS[m].label}</State>
export const Dealer = ({ d, s = 34, sub, link = true }) => { const inner = <><Shop m={d.mood} front={d.front} s={s} /><span><b>{d.name}</b><small>{sub ?? (d.city === d.name ? d.region : d.city)}</small></span></>; return link ? <button type="button" className="fr-kim" onClick={(e) => { e.stopPropagation(); openDealer(d.id) }}>{inner}</button> : <span className="fr-kim">{inner}</span> }
const INKS = ["#0077b6", "#c98500", "#6552c9", "#0d8a6a", "#c9522b", "#a83268"]
/** İşletme simgesi: baş harfleri, sabit rengiyle */
export const Avatar = ({ name, s = 32, big }) => { const w = name.replace(/ Grubu$/, "").split(" "), h = [...name].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7); return <i className="fr-pul" style={{ "--tone": INKS[h % INKS.length], width: s, height: s, borderRadius: big ? "28%" : "50%", fontStyle: "normal", fontSize: s * 0.36, fontWeight: 600 }}>{(w[0][0] + (w[1]?.[0] ?? "")).toLocaleUpperCase("tr")}</i> }
export const Cust = ({ c, s = 32, sub, link }) => { const inner = <><Avatar name={c.name} s={s} big={c.big} /><span><b>{c.name}</b><small>{sub ?? c.dealerName}</small></span></>; return link ? <button type="button" className="fr-kim" onClick={(e) => { e.stopPropagation(); go(`musteriler/${c.id}`) }}>{inner}</button> : <span className="fr-kim">{inner}</span> }
export const Person = ({ name, sub, s = 32 }) => <span className="fr-kim"><Face name={name} size={s} tip={false} /><span><b>{name}</b>{sub && <small>{sub}</small>}</span></span>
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

/** Aktivite satırları */
export const Feed = ({ items, dealer = true }) => items.length ? <ul className="fr-olay">{items.map((a) => <li key={a.id}><Kind t={a.kind} /><div><b>{dealer ? <button type="button" className="fr-git" onClick={() => openDealer(a.dealer)}>{a.dealerName}</button> : a.label}</b><p>{a.text}</p></div><small data-tip={`${a.whoName}, ${day(a.date)} ${a.hour}`}>{a.day === 0 ? a.hour : rel(a.date)}</small></li>)}</ul> : <p className="fr-bos">Kayıt yok</p>
export const More = ({ children, onClick, icon }) => <button type="button" className="fv-more" onClick={onClick}>{children}{icon && <Icon of={icon} size={14} />}</button>
export { Kind, Prod, Shop, Stars, Tile, Silhouette }
