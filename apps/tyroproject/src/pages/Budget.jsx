// Bütçe: hangi proje tavanını zorluyor, para hangi ayda gidiyor, aradaki fark nereden geliyor.
import { useMemo, useState } from "react"
import { money, monthYear, num, pct, sum, usePhone, useRoute } from "@tyro/ui"
import { HOME, INITIAL, TODAY, dateAt, derive, openProject, setQuery, usePlan, when, yarn } from "@/state/index.js"
import { AREA_PICK, Bar, Bridge, Card, Columns, Dot, Export, Fill, Key, More, None, Page, Pills, Proj, State, Strip, Table, hitsOf, useFew, useLook, useProjects } from "@/look/parts.jsx"
import { Burn } from "@/motif/Burn.jsx"
import { Spend } from "./Overview.jsx"
import { useSift } from "@/state/route.js"
import "./pages.css"

const LOOKS = [{ id: "projeler", label: "Projeler" }, { id: "aylar", label: "Ay ay" }, { id: "fark", label: "Fark nereden?" }]
const KIND = [{ id: "asan", label: "Tavanı aşacak", tone: "var(--fv-neg)", ok: (p) => p.budget.bust }, { id: "sinirda", label: "Sınırda", tone: "var(--fv-warn)", ok: (p) => !p.budget.bust && p.budget.ratio > 0.97 && p.state !== "bitti" }, { id: "rahat", label: "Payı var", tone: "var(--fv-pos)", ok: (p) => p.budget.ratio <= 0.97 }]
export const MoneyTag = ({ b }) => <State t={b.bust ? "kotu" : b.ratio > 0.97 ? "uyari" : "iyi"}>{b.bust ? "Aşacak" : b.ratio > 0.97 ? "Sınırda" : "Payı var"}</State>
const diff = (b) => <span data-t={b.bust ? "kotu" : b.over < 0 ? "iyi" : undefined}>{b.over > 0 ? "+" : "−"}{money(Math.abs(b.over))}</span>

export function Budget() {
  const D = usePlan(), sift = useSift(), [look, setLook] = useLook("butce", LOOKS), all = useProjects(D, sift), kind = KIND.find((k) => k.id === sift.durum), rows = useMemo(() => (kind ? all.filter(kind.ok) : all), [all, kind]), cap = sum(rows, (p) => p.budget.cap), spent = sum(rows, (p) => p.budget.spent), eac = sum(rows, (p) => p.budget.eac), bust = rows.filter((p) => p.budget.bust), View = { projeler: List, aylar: Months, fark: Gap }[look]
  return (
    <Page name="Bütçe" sub={`${num(rows.length)} proje`} flow className={`pj-butce is-${look}`} looks={LOOKS} look={look} onLook={setLook}
      acts={<Export file="Bütçe" rows={rows} columns={[{ title: "Proje", key: "name", width: 26 }, { title: "Konu", key: "areaName", width: 18 }, { title: "Tavan", value: (p) => p.budget.cap, format: "#,##0" }, { title: "Harcanan", value: (p) => Math.round(p.budget.spent), format: "#,##0" }, { title: "Kalan iş", value: (p) => Math.round(p.budget.ahead), format: "#,##0" }, { title: "Bitişte beklenen", value: (p) => Math.round(p.budget.eac), format: "#,##0" }, { title: "Fark", value: (p) => Math.round(p.budget.over), format: "#,##0" }]} />}
      bar={<><Bar sift={sift} find="Proje ara" hits={hitsOf(["proje"])} picks={[AREA_PICK]}><Pills label="Durum" value={sift.durum} onPick={(v) => sift.set({ durum: v })} items={KIND.map((k) => ({ ...k, n: all.filter(k.ok).length }))} /></Bar>
        <Strip items={[{ id: "tavan", name: "Onaylı tavan", v: money(cap), note: `${num(rows.length)} projede`, onClick: () => setLook("projeler") }, { id: "harcanan", name: "Harcanan", v: money(spent), note: cap ? `tavanın ${pct(spent / cap)} kadarı` : "", onClick: () => setLook("aylar") }, { id: "beklenen", name: "Bitişte beklenen", v: money(eac), note: `kalan ${money(eac - spent)}`, onClick: () => setLook("fark") }, { id: "fark", name: eac > cap ? "Tavanı aşan" : "Tavana kalan", v: money(Math.abs(cap - eac)), note: bust.length ? `${num(bust.length)} proje aşacak` : "aşan proje yok", tone: eac > cap ? "kotu" : "iyi", on: sift.durum === "asan", onClick: () => sift.set({ durum: sift.durum === "asan" ? null : "asan" }) }]} /></>}>
      {rows.length ? <View D={D} rows={rows} /> : <Card><None onClear={sift.clear} /></Card>}
    </Page>
  )
}

// ── Projeler ve seçilenin eğrisi ──
function List({ D, rows }) {
  const phone = usePhone()
  const { query } = useRoute(HOME), sel = rows.find((p) => p.id === query.sec) ?? [...rows].filter((p) => p.state !== "bitti").sort((a, b) => b.budget.ratio - a.budget.ratio)[0] ?? rows[0]
  return <div className="fw-iki pj-yanli" style={{ "--yan": "clamp(19rem, 26vw, 24rem)" }}>
    <Card light="liste"><Table min={phone ? 1 : 38} rows={rows} label="Bütçe" sortBy={["oran", -1]} onPick={(p) => setQuery({ sec: p.id })} picked={sel.id} columns={[
      { key: "ad", title: "Proje", width: "36%", get: (p) => p.name, render: (p) => <Proj p={p} s={34} link={false} /> },
      { key: "oran", title: "Harcama", width: "22%", tip: "Koyu harcanan, açık bitişte beklenen, çentik tavan", get: (p) => (p.state === "bitti" ? p.budget.ratio - 1 : p.budget.ratio), render: (p) => <Spend b={p.budget} /> },
      { key: "tavan", title: "Tavan", width: "14%", right: true, get: (p) => p.budget.cap, render: (p) => money(p.budget.cap) },
      { key: "bek", title: "Beklenen", width: "14%", right: true, get: (p) => p.budget.eac, render: (p) => <b>{money(p.budget.eac)}</b> },
      { key: "fark", title: "Fark", width: "14%", right: true, get: (p) => p.budget.over, render: (p) => diff(p.budget) },
    ].filter((c) => !phone || ["ad", "oran", "bek"].includes(c.key)).map((c) => (phone ? { ...c, width: { ad: "46%", oran: "28%", bek: "26%" }[c.key] } : c))} /></Card>
    <MoneyPanel key={sel.id} p={sel} />
  </div>
}
/** Seçili projenin harcama eğrisi ve satın almaları */
export function MoneyPanel({ p, full }) {
  const b = p.budget
  return <Card light="egri" name={full ? "Harcama eğrisi" : p.name} side={full ? <MoneyTag b={b} /> : <More onClick={() => openProject(p.id, "butce")}>Projeyi aç</More>}>
    <div className="fw-govde pj-egri">
      <div className="pj-uc"><span><small>Harcanan</small><b>{money(b.spent)}</b></span><span><small>Kalan iş</small><b>{money(b.ahead)}</b></span><span data-t={b.bust ? "kotu" : undefined}><small>Bitişte</small><b>{money(b.eac)}</b></span></div>
      <div className="pj-egri-cizim"><Burn b={b} dol /></div>
      <Key items={[["Harcanan", "duz", "var(--ty-ink)"], ["Beklenen", "duz", "var(--ty-light)"], ["Plan", "kesik", "var(--ty-ink-4)"]]} />
      {b.buys.length > 0 && <><h4 className="pj-ara">Satın almalar</h4><ul className="fw-sira" style={{ "--k": "4rem minmax(0,1fr) auto" }}>{b.buys.map((x, i) => <li key={i}><div><small className="ty-3">{when(x.w * 7)}</small><span>{x.name}</span><em>{money(x.v)}<small>{x.w < 0 ? "ödendi" : "bekliyor"}</small></em></div></li>)}</ul></>}
    </div>
  </Card>
}

// ── Ay ay ──
const monthKey = (w) => { const d = dateAt(w * 7); return +new Date(d.getFullYear(), d.getMonth(), 1) }
/** Aylara göre: emek, satın alma, ilk plan; proje kırılımıyla */
function monthly(D, rows) {
  const first = derive(INITIAL), m = new Map(), at = (k) => m.get(k) ?? m.set(k, { m: k, work: 0, buy: 0, was: 0, by: new Map() }).get(k)
  for (const p of rows) { for (const x of D.flow(p.id)) { const q = at(monthKey(x.w)), buy = sum(p.budget.buys.filter((b) => b.w === x.w), (b) => b.v), all = x.w < 0 ? x.real : x.plan; q.buy += buy; q.work += all - buy; q.by.set(p.id, (q.by.get(p.id) ?? 0) + all) } for (const x of first.flow(p.id)) at(monthKey(x.w)).was += x.plan }
  return [...m.values()].sort((a, b) => a.m - b.m).slice(-16)
}
function Months({ D, rows }) {
  const list = useMemo(() => monthly(D, rows), [D, rows]), here = +new Date(TODAY.getFullYear(), TODAY.getMonth(), 1), [on, setOn] = useState(null), sel = list.find((x) => x.m === (on ?? here)) ?? list[0], by = [...sel.by].sort((a, b) => b[1] - a[1]), top = by[0]?.[1] || 1, date = (m) => new Date(m), total = sel.work + sel.buy, [few, more] = useFew(by.filter(([, v]) => v > 0), 7, "proje")
  return <div className="fw-iki pj-yanli" style={{ "--yan": "clamp(19rem, 26vw, 24rem)" }}>
    <Card light="aylar" name="Aylık harcama" side={<Key items={[["Emek", "kutu", "var(--fv-bar)"], ["Satın alma", "kutu", "var(--fv-cast)"], ["İlk plan", "centik", "var(--fv-past)"]]} />}>
      <Columns label="Aylık harcama" months={list.map((x) => ({ m: x.m, parts: [x.work, x.buy], was: x.was }))} tones={["var(--fv-bar)", "var(--fv-cast)"]} on={sel.m} onPick={setOn} dateOf={date} card={(x) => <><b>{monthYear(date(x.m))}</b><dl className="fv-dl"><dt>Emek</dt><dd>{money(x.parts[0])}</dd><dt>Satın alma</dt><dd>{money(x.parts[1])}</dd><dt>İlk plan</dt><dd>{money(x.was)}</dd></dl></>} />
      <footer className="fv-foot"><span>{monthYear(date(here))} öncesi gerçekleşen, sonrası beklenen</span></footer>
    </Card>
    <Card light="ay" name={monthYear(date(sel.m))} side={<b>{money(total)}</b>}><div className="fw-govde"><ul className="fw-sira" style={{ "--k": "minmax(0,2.2fr) minmax(2.5rem,1fr) 4.5rem" }}>{few.map(([pr, v]) => <li key={pr}><button type="button" onClick={() => openProject(pr, "butce")}><Dot pr={pr} link={false} /><Fill v={v / top} tone={yarn(pr)} /><em>{money(v)}</em></button></li>)}</ul>{more}</div>
      <footer className="fv-foot"><span>İlk plana göre</span><b data-t={total > sel.was * 1.02 ? "kotu" : undefined}>{Math.abs(total - sel.was) < 500 ? "aynı" : `${total > sel.was ? "+" : "−"}${money(Math.abs(total - sel.was))}`}</b></footer></Card>
  </div>
}

// ── Fark nereden? Tavandan beklenene, proje proje ──
function Gap({ rows }) {
  const cap = sum(rows, (p) => p.budget.cap), eac = sum(rows, (p) => p.budget.eac), order = [...rows].sort((a, b) => Math.abs(b.budget.over) - Math.abs(a.budget.over)), head = order.slice(0, 7), rest = order.slice(7), other = sum(rest, (p) => p.budget.over)
  const steps = [{ label: "Tavan", v: cap, kind: "tam" }, ...head.sort((a, b) => b.budget.over - a.budget.over).map((p) => ({ id: p.id, label: p.name.split(" ").slice(0, 2).join(" "), v: p.budget.over, kind: p.budget.over > 0 ? "art" : "az", tone: p.budget.over > 0 ? "var(--fv-neg)" : "var(--fv-pos)", tip: `${p.name}: tavan ${money(p.budget.cap)}, beklenen ${money(p.budget.eac)}` })), ...(rest.length ? [{ label: `Diğer ${rest.length}`, v: other, kind: other > 0 ? "art" : "az", tone: other > 0 ? "var(--fv-neg)" : "var(--fv-pos)" }] : []), { label: "Beklenen", v: eac, kind: "tam", tone: "var(--fv-cast)" }]
  return <div className="pj-sayfa">
    <Card light="kopru" name={eac > cap ? `Tavan ${money(eac - cap)} aşılacak` : `Tavanın ${money(cap - eac)} altında bitecek`} side={<Key items={[["Aşan", "kutu", "var(--fv-neg)"], ["Artan", "kutu", "var(--fv-pos)"]]} />}><Bridge steps={steps} from={0.94} label="Tavandan beklenen harcamaya" onPick={(s) => s.id && openProject(s.id, "butce")} /><footer className="fv-foot"><span>Sütuna bas, projenin bütçesi açılsın</span></footer></Card>
    <Card light="neden" name="Aşanlar neden aşıyor?"><div className="fw-govde">{rows.some((p) => p.budget.bust) ? <ul className="fw-sira" style={{ "--k": "minmax(0,1fr) auto" }}>{rows.filter((p) => p.budget.bust).sort((a, b) => b.budget.over - a.budget.over).map((p) => <li key={p.id}><button type="button" onClick={() => openProject(p.id, "butce")}><span className="pj-iki"><b>{p.name}</b><small>{why(p)}</small></span><em data-t="kotu">+{money(p.budget.over)}<small>{pct(p.budget.ratio)}</small></em></button></li>)}</ul> : <p className="fw-bos">Hiçbir proje tavanı aşmıyor</p>}</div></Card>
  </div>
}
const why = (p) => [p.burn > 1.04 && `harcama plandan ${pct(p.burn - 1)} hızlı`, p.debt > 0.08 && `iş ${pct(p.debt)} geride`, p.stones.some((t) => t.trail.length > 1) && "tarihi ertelendi"].filter(Boolean).slice(0, 2).join(", ") || "kalan iş beklenenden pahalı"
