// Senaryolar: Yan yana (önce sonuç, sonra plandan farkı), Deneme masası (dört ayar, anında sonuç) ve Cetvel (hangisi hedefe yetişir).
// Seçili senaryonun altında "Neden bu sonuç?": plandan ona her ayar kaç lira getirdi, en çok hangi ürün oynadı.
import { useEffect, useMemo, useRef, useState } from "react"
import Add01Icon from "@hugeicons/core-free-icons/Add01Icon"
import ChartIncreaseIcon from "@hugeicons/core-free-icons/ChartIncreaseIcon"
import Coins01Icon from "@hugeicons/core-free-icons/Coins01Icon"
import Copy01Icon from "@hugeicons/core-free-icons/Copy01Icon"
import Delete02Icon from "@hugeicons/core-free-icons/Delete02Icon"
import DollarCircleIcon from "@hugeicons/core-free-icons/DollarCircleIcon"
import LeftToRightListBulletIcon from "@hugeicons/core-free-icons/LeftToRightListBulletIcon"
import Megaphone01Icon from "@hugeicons/core-free-icons/Megaphone01Icon"
import MoreVerticalIcon from "@hugeicons/core-free-icons/MoreVerticalIcon"
import PencilEdit02Icon from "@hugeicons/core-free-icons/PencilEdit02Icon"
import RefreshIcon from "@hugeicons/core-free-icons/RefreshIcon"
import RulerIcon from "@hugeicons/core-free-icons/RulerIcon"
import SlidersHorizontalIcon from "@hugeicons/core-free-icons/SlidersHorizontalIcon"
import SquareUnlock02Icon from "@hugeicons/core-free-icons/SquareUnlock02Icon"
import Tick02Icon from "@hugeicons/core-free-icons/Tick02Icon"
import { Button, Face, Field, Icon, Input, Menu, Orb, Pop, Slider, num, pct, toast, useRoute, useSize } from "@tyro/ui"
import { More } from "@tyro/ui/work.jsx"
import { Pic, PicName } from "../look/Pic.jsx"
import { Bar, Big, Card, Export, Hint, KEY, Key, Line, None, Page, Rows, Section, State, Table, Tens, Up, bend, marks, monAt, monLong, plus, rangeOf, spanText, useLook, useSift, useUnit } from "../look/parts.jsx"
import { LEVERS, MONTHS, adoptScenario, adoptTrial, allLocked, commitLevers, dropTrial, editScenario, fmt, openProduct, readLever, recallPlan, removeScenario, saveScenario, scenarioWorld, seeker, store, tryLevers, useLive, usePlan } from "../state/index.js"
import { useHints } from "../state/insights.jsx"
import "./Scenarios.css"

const LOOKS = [{ id: "yan", label: "Yan yana", icon: LeftToRightListBulletIcon }, { id: "deneme", label: "Deneme masası", icon: SlidersHorizontalIcon }, { id: "cetvel", label: "Cetvel", icon: RulerIcon }]
const ICON = { fiyat: Coins01Icon, kur: DollarCircleIcon, buyume: ChartIncreaseIcon, kampanya: Megaphone01Icon }
const lira = fmt("lira"), ton = fmt("ton"), same = (a, b) => LEVERS.every((l) => Math.abs((a[l.id] ?? 0) - (b[l.id] ?? 0)) < 1e-9)
const tint = (i) => `var(--sn-${(i % 5) + 1})`
const factsOf = (W, sel, m) => ({ W, t: W.total(sel, "lira", m), o: W.measures(sel, m), months: W.months(sel, "lira") })
/** Plandan senaryoya: ayarlar sırayla eklenir, her birinin satışa etkisi. [{ id, name, say, v }] */
function stepsOf(x, s, sel, m) {
  let L = { ...s.base }, extra = [], was = scenarioWorld({ levers: L, extra }, s).sums(sel, "lira", m).mid
  const add = (q) => { const now = scenarioWorld({ levers: L, extra }, s).sums(sel, "lira", m).mid, v = now - was; was = now; return { ...q, v } }
  return [...LEVERS.filter((l) => Math.abs((x.levers[l.id] ?? 0) - (s.base[l.id] ?? 0)) > 1e-9).map((l) => { L = { ...L, [l.id]: x.levers[l.id] ?? 0 }; return add({ id: l.id, name: l.label, say: readLever(l, L[l.id]) }) }), ...(x.extra ?? []).filter((e) => !s.events.some((q) => q.id === e.id)).map((e) => { extra = [...extra, e]; return add({ id: "kampanya", name: e.name, say: `${e.len} hafta` }) })]
}
/** Senaryonun plandan farklı ayarları */
const unlike = (x, s) => [...LEVERS.filter((l) => x.id === "plan" ? x.levers[l.id] : Math.abs((x.levers[l.id] ?? 0) - (s.base[l.id] ?? 0)) > 1e-9).map((l) => ({ id: l.id, name: l.label, say: readLever(l, x.levers[l.id] ?? 0) })), ...(x.extra ?? []).map((e) => ({ id: "kampanya", name: e.name }))]
/** Ürünlerin iki dünya arasındaki farkı, en çok oynayan üstte */
const movesOf = (A, B, sel, m, has) => { const old = Object.fromEntries(A.products("lira", m, sel.region).map((p) => [p.code, p.value])); return B.products("lira", m, sel.region).filter(has).map((p) => ({ ...p, was: old[p.code], diff: p.value - old[p.code], rate: p.value / old[p.code] - 1 })).sort((a, b) => Math.abs(b.diff) - Math.abs(a.diff)) }

export default function Scenarios() {
  const w = usePlan(), s = store.use(), sift = useSift(), { sel } = sift, { m } = useUnit(), [look, setLook] = useLook("senaryolar", LOOKS), { query, go } = useRoute("ufuk"), hints = useHints("senaryolar")
  const all = useMemo(() => [{ id: "plan", name: "Plan", by: "Ömer Gümüş", levers: s.base, tone: "var(--fv-cast)", ...factsOf(w, sel, m) }, ...s.scenarios.map((x, i) => ({ ...x, tone: tint(i), isIn: s.adopted === x.id && same(x.levers, s.base), ...factsOf(scenarioWorld(x, s), sel, m) }))], [w, s, m, JSON.stringify(sel)]) // eslint-disable-line
  const named = all.filter((x) => x.id !== "plan" && sift.q && sift.hit(x.name, x.by)), list = named.length ? [all[0], ...named] : all, locked = allLocked(s), put = (patch) => go("senaryolar", { ...query, ...patch }, { replace: true })
  const act = {
    adopt: (x) => { const undo = adoptScenario(x.id); if (undo) toast(`${x.name} plana alındı`, { undo }) },
    edit: (x) => { commitLevers(x.levers); setLook("deneme", { sec: x.id }) },
    copy: (x) => { const { undo } = saveScenario(`${x.name} 2`, x.levers, x.extra); toast("Kopyalandı", { undo }) },
    drop: (x) => toast(`${x.name} silindi`, { undo: removeScenario(x.id) }),
    fresh: () => { dropTrial(); setLook("deneme", { sec: undefined }) },
  }
  const columns = [{ title: "Senaryo", key: "name", width: 22 }, { title: "Hazırlayan", key: "by", width: 20 }, ...LEVERS.map((l) => ({ title: l.label, get: (x) => readLever(l, x.levers[l.id] ?? 0), width: 12 })), { title: "Satış", get: (x) => x.t.mid, format: "#,##0" }, { title: "Kâr", get: (x) => x.o.kar, format: "#,##0" }, { title: "Marj", get: (x) => x.o.marj, format: "0.0%" }, { title: "Miktar", get: (x) => x.o.ton, format: "#,##0" }, { title: "Hedefe göre", get: (x) => x.t.gap, format: "#,##0" }, { title: "Hedefi tutturma", get: (x) => x.t.odds, format: "0%" }]
  const View = { yan: Sides, deneme: Desk, cetvel: Ruler }[look]
  return (
    <Page flow name="Senaryolar" sub={spanText(m)} looks={LOOKS} look={look} onLook={setLook} acts={<>{locked && <Button icon={SquareUnlock02Icon} tip="Bütün aylar kilitli, senaryo rakamı oynatmaz" onClick={() => toast("Kilitler açıldı", { undo: recallPlan() })}>Kilitleri aç</Button>}<Export file="Senaryolar" columns={columns} rows={all} />{look !== "deneme" && <Button kind="ink" icon={Add01Icon} onClick={act.fresh}>Yeni senaryo</Button>}</>}
      bar={<Bar sift={sift} unit={false} placeholder={look === "deneme" ? "Ürün ya da aile ara" : "Senaryo, kişi ya da ürün ara"} />} hint={look !== "deneme" && <Hint of={hints} />}>
      <View {...{ w, s, sift, sel, m, all, list, act, query, put, go }} />
    </Page>
  )
}

// ── Neden bu sonuç? Plandan senaryoya: hangi ayar kaç lira getirdi; yanında en çok oynayan ürünler ──
function Steps({ x, plan, s, sel, m, act }) {
  const list = useMemo(() => stepsOf(x, s, sel, m), [x.id, s, m, JSON.stringify(sel)]), hi = Math.max(0, ...list.map((q) => q.v)), lo = Math.min(0, ...list.map((q) => q.v)), span = hi - lo || 1, zero = (-lo / span) * 100 // eslint-disable-line
  return (
    <Card className="s4w" name="Plandan farkı nereden?" side={<Button kind="ghost" size="sm" icon={PencilEdit02Icon} onClick={() => act.edit(x)}>Masada dene</Button>}>
      <p className="s4w-uc"><span>Plan</span><b>{lira(plan.t.mid)}</b></p>
      <ul>{list.map((q, i) => <li key={i}><Icon of={ICON[q.id]} size={18} /><span>{q.name}<small>{q.say}</small></span><i><u data-t={q.v < 0 ? "-" : "+"} style={{ left: `${q.v < 0 ? zero + (q.v / span) * 100 : zero}%`, width: `${Math.max(0.6, (Math.abs(q.v) / span) * 100)}%` }} /></i><b data-t={Math.abs(q.v) < 1e5 ? undefined : q.v < 0 ? "-" : "+"}>{Math.abs(q.v) < 1e5 ? "etkisi yok" : plus(lira)(q.v)}</b></li>)}</ul>
      <p className="s4w-uc" data-son=""><span><i style={{ background: x.tone }} />{x.name}</span><b>{lira(x.t.mid)}</b></p>
    </Card>
  )
}
const Moved = ({ list, region }) => <Card name="En çok etkilenen ürünler"><ul className="s4w-u">{list.slice(0, 5).map((p) => <li key={p.code}><button type="button" onClick={() => openProduct(p.code, region)}><Pic code={p.code} s={34} /><span>{p.name}</span><b>{plus(lira)(p.diff)}</b><Up v={p.rate} /></button></li>)}</ul></Card>

// ── Yan yana: her kart bir senaryo; önce sonuç, sonra plandan farklı ayarları ──
function Small({ x, plan, top }) { const X = (i) => 3 + (i / 11) * 204, Y = (v) => 60 - ((v - top * 0.4) / (top * 0.6)) * 54, c = (ms) => bend(ms.map((a, i) => [X(i), Y(a.value)])); return <svg viewBox="0 0 210 64" preserveAspectRatio="none" className="s4a-mini" aria-hidden="true"><path d={`${c(x.months)}L207 64L3 64Z`} fill={x.tone} opacity=".1" />{x.id !== "plan" && <path d={c(plan.months)} fill="none" stroke="var(--ty-ink-4)" strokeWidth="1.800" strokeDasharray="3 3" />}<path d={c(x.months)} fill="none" stroke={x.tone} strokeWidth="2.400" strokeLinecap="round" /></svg> }
const bestOf = (list) => [...list.slice(1)].sort((a, b) => b.t.odds - a.t.odds)[0]
function Sides({ s, sift, sel, m, list, act, query, put, go }) {
  const plan = list[0], top = Math.max(...list.flatMap((x) => x.months.map((a) => a.value))), on = list.find((x) => x.id === query.sec && x.id !== "plan") ?? bestOf(list), win = (get, x) => list.length > 1 && get(x) === Math.max(...list.map(get)) && <i className="s4a-en" data-tip="Aralarında en iyisi"><Icon of={Tick02Icon} size={12} weight={2.4} /></i>
  const facts = [["Kâr", (x) => x.o.kar, lira], ["Marj", (x) => x.o.marj, (v) => pct(v, 1)]], odds = (x) => x.t.odds
  return (
    <>
      <div className="fv-izg s4a" data-light="senaryolar" style={{ "--n": Math.min(4, Math.max(3, list.length)) }}>{list.map((x) => { const own = x.id === "plan", gap = x.t.gap, sets = unlike(x, s); return (
        <section key={x.id} className="fv-kart" data-on={x === on || undefined} data-p={own || undefined}>
          <header><h3><i style={{ background: x.tone }} />{x.name}</h3><div>{own ? <span className="s4a-su">şu an</span> : <><Face name={x.by} size={24} /><Menu label={x.name} align="end" items={[{ id: "duzenle", label: "Düzenle", icon: PencilEdit02Icon, run: () => act.edit(x) }, { id: "kopya", label: "Kopyala", icon: Copy01Icon, run: () => act.copy(x) }, { id: "sil", label: "Sil", icon: Delete02Icon, tone: "bad", run: () => act.drop(x) }]}><Button kind="ghost" size="sm" icon={MoreVerticalIcon} tip="Diğer" /></Menu></>}</div></header>
          <button type="button" className="s4a-sec" aria-pressed={own ? undefined : x === on} data-tip={own ? "Hedefe yolu gör" : `Hedefe göre ${plus(lira)(gap)}, neden?`} onClick={() => (own ? go("ufuk", { gorunum: "yol" }) : put({ sec: x.id }))}>
            <Big>{lira(x.t.mid)}</Big><State t={gap < 0 ? "kotu" : "iyi"}>{Math.abs(gap) < x.t.target * 0.0005 ? "tam hedefte" : plus(lira)(gap)}</State>
            <Small x={x} plan={plan} top={top} />
            <span className="s4a-sans" data-tip="Hedefi tutturma ihtimali"><Tens v={x.t.odds} /><b>{pct(x.t.odds)}</b><small>ihtimal</small>{win(odds, x)}</span>
          </button>
          <dl>{facts.map(([name, get, write]) => <div key={name}><dt>{name}</dt><dd>{win(get, x)}{write(get(x))}</dd></div>)}</dl>
          <div className="s4a-ayar">{sets.length ? sets.map((q) => <span key={q.id + q.name}><Icon of={ICON[q.id]} size={14} />{q.name}{q.say && <b>{q.say}</b>}</span>) : <em>{own ? "" : "planla aynı"}</em>}</div>
          <footer>{own ? <Button size="sm" onClick={() => go("plan")}>Planı aç</Button> : x.isIn ? <span className="fv-tamam"><Icon of={Tick02Icon} size={14} />planda</span> : <Button size="sm" onClick={() => act.adopt(x)}>Plana al</Button>}</footer>
        </section>) })}</div>
      {on && <Section name="Neden bu sonuç?" note={`${on.name} · ${ton(on.o.ton)}`}><div className="fv-altin"><Steps {...{ x: on, plan, s, sel, m, act }} /><Moved list={movesOf(plan.W, on.W, sel, m, sift.sel.family || sift.sel.code ? sift.has : () => true)} region={sel.region} /></div></Section>}
    </>
  )
}

// ── Deneme masası: solda dört ayar, sağda cevabı ──
function Save({ onSave, name: first }) {
  const box = useRef(null), [open, show] = useState(false), [name, setName] = useState(first), done = () => { show(false); onSave(name) }
  return <span ref={box}><Button kind="ink" size="sm" onClick={() => { setName(first); show(!open) }}>Kaydet</Button><Pop anchor={box} open={open} onClose={() => show(false)} align="end" pad label="Senaryoyu kaydet" width="17rem"><form className="fv-event" onSubmit={(e) => { e.preventDefault(); done() }}><Field label="Ad"><Input value={name} onChange={setName} autoFocus /></Field><Button kind="ink" type="submit">Kaydet</Button></form></Pop></span>
}
function Desk({ s, sift, sel, m, all, query, put, act }) {
  const live = useLive(), plan = all[0], from = all.find((x) => x.id === query.sec && x.id !== "plan"), { levers } = live, D = from?.extra?.length ? scenarioWorld({ levers, extra: from.extra }, s) : live.w, now = useMemo(() => factsOf(D, sel, m), [D, m, JSON.stringify(sel)]), moved = !same(levers, s.base) || !!from?.extra?.length // eslint-disable-line
  const band = useMemo(() => (live.dragging ? undefined : rangeOf(D, sel, "lira")), [D, live.dragging, JSON.stringify(sel)]), [at, setAt] = useState(null), [full, setFull] = useState(false), rows = movesOf(live.plan, D, sel, m, sift.has), key = JSON.stringify(levers) // eslint-disable-line
  // Her ayarın tek başına getirdiği; sürüklerken son hâli durur
  const held = useRef({}), gain = useMemo(() => (live.dragging ? held.current : (held.current = Object.fromEntries(stepsOf({ levers, extra: [] }, s, sel, m).map((q) => [q.id, q.v])))), [key, live.dragging, s, m, JSON.stringify(sel)]) // eslint-disable-line
  const low = Math.min(...now.months.slice(0, m).flatMap((x, i) => [x.value, x.target, plan.months[i].value])) * 0.8, short = now.t.mid < now.t.target * 0.9995
  const set = (x) => { commitLevers(x.levers); put({ sec: x.id }) }, reset = () => { dropTrial(); put({ sec: undefined }) }
  const save = (name) => { const { id, undo } = saveScenario(name, levers, from?.extra ?? []); put({ sec: id }); toast(`${name} kaydedildi`, { undo }) }
  const reach = () => { const l = seeker({ levers, extra: from?.extra ?? [] }, s, sel, "lira", m)(now.t.target * 1.0005); toast("Ayarlar hedefe uydu", { undo: commitLevers(l) }) }
  let n = 1; while (s.scenarios.some((x) => x.name === `Senaryo ${n}`)) n++
  // Senaryo seçili gelindiyse ve masada deneme yoksa ayarları onunki olur
  useEffect(() => { if (from && same(levers, s.base) && !same(from.levers, s.base)) commitLevers(from.levers); return () => tryLevers(null) }, [from?.id]) // eslint-disable-line
  return (
    <>
      <div className="s4b">
        <Card name="Ne değişsin?" light="kollar" side={moved && <Button kind="ghost" size="sm" icon={RefreshIcon} onClick={reset}>Sıfırla</Button>}>
          <div className="s4b-l">{LEVERS.map((l) => { const v = gain[l.id]; return <div key={l.id} className="s4b-ay"><header><span><Icon of={ICON[l.id]} size={18} />{l.label}</span><b data-d={levers[l.id] ? "" : undefined}>{readLever(l, levers[l.id])}</b></header><Slider value={levers[l.id]} min={l.min} max={l.max} step={l.step} origin={0} mark={s.base[l.id] || undefined} onChange={(q) => tryLevers({ [l.id]: q })} onCommit={(q) => commitLevers({ [l.id]: q })} label={l.label} format={(q) => readLever(l, q)} /><footer><span>{readLever(l, l.min)}</span>{v != null && Math.abs(v) >= 1e5 && <b data-t={v < 0 ? "-" : "+"} data-tip="Satışa etkisi">{plus(lira)(v)}</b>}<span>{readLever(l, l.max)}</span></footer></div> })}</div>
          {short && <div className="s4b-git"><Button kind="light" onClick={reach}><Orb size={18} follow={false} />Hedefe götür</Button></div>}
          <div className="s4b-h"><h4>Hazır başlangıç</h4><div>{all.slice(1).map((x) => <button key={x.id} type="button" className="fv-hap" aria-pressed={from?.id === x.id} onClick={() => set(x)}><i style={{ background: x.tone }} />{x.name}</button>)}</div></div>
        </Card>
        <Card className="s4b-r" name={from ? from.name : "Sonuç"} side={moved && <span className="s4b-son">{from && !same(from.levers, levers) && <Button size="sm" onClick={() => toast(`${from.name} güncellendi`, { undo: editScenario(from.id, { levers }) })}>Güncelle</Button>}<Button size="sm" onClick={() => (from && same(from.levers, levers) ? act.adopt(from) : toast("Deneme plana alındı", { undo: adoptTrial() }))}>Plana al</Button><Save key={n} name={from ? `${from.name} 2` : `Senaryo ${n}`} onSave={save} /></span>}>
          <div className="s4b-o" aria-live="polite">
            <div><label>Satış</label><Big>{lira(now.t.mid)}</Big><p>{moved ? <><Up v={now.t.mid / plan.t.mid - 1} />{plus(lira)(now.t.mid - plan.t.mid)}</> : "planla aynı"}</p></div>
            <div><label>Hedefe göre</label><Big>{plus(lira)(now.t.gap)}</Big><p>hedef {lira(now.t.target)}</p></div>
            <div><label>Hedefi tutturma</label><strong>{pct(now.t.odds)}</strong><p><Tens v={now.t.odds} /></p></div>
            <div><label>Kâr</label><Big>{lira(now.o.kar)}</Big><p>{moved ? <><Up v={now.o.kar / plan.o.kar - 1} />{plus(lira)(now.o.kar - plan.o.kar)}</> : `marj ${pct(now.o.marj, 1)}`}</p></div>
          </div>
          <Line months={plan.months} m={m} band={band} extra={now.months.map((x) => x.value)} past={false} floor={low} days={false} at={at} onAt={setAt} f={lira} card={(i) => <><h4>{monLong(i)} {MONTHS[i].date.getFullYear()}</h4><Rows items={[["Deneme", lira(now.months[i].value), "t"], ["Plan", lira(plan.months[i].value), "p"], ["Hedef", lira(plan.months[i].target), "h"]]} /></>} />
          <div className="s4b-alt"><Key items={[["Deneme", "", "var(--fv-cast)"], KEY.band, ["Plan", "", "var(--ty-ink-3)"], KEY.goal]} /></div>
        </Card>
      </div>
      <Section name="En çok etkilenen ürünler" note={moved && rows.length > 6 ? `${rows.length} üründen` : undefined}>
        <Card>{!rows.length ? <None onClear={sift.clear} /> : !moved ? <div className="fv-none"><span>Bir ayar oynayınca ürünler burada sıralanır</span><Button size="sm" onClick={() => toast("3 hafta kampanya denendi", { undo: commitLevers({ kampanya: 3 }) })}>3 hafta kampanya dene</Button></div> : <>
          <Table label="Etkilenen ürünler" rows={full ? rows : rows.slice(0, 6)} id={(p) => p.code} onPick={(p) => openProduct(p.code, sel.region)} columns={[{ key: "name", title: "Ürün", sort: false, width: "40%", tel: "64%", render: (p) => <PicName p={p} /> }, { key: "was", title: "Planda", sort: false, right: true, width: "15%", render: (p) => lira(p.was) }, { key: "value", title: "Denemede", sort: false, right: true, width: "15%", render: (p) => <b>{lira(p.value)}</b> }, { key: "diff", title: "Fark", sort: false, right: true, width: "16%", tel: "36%", render: (p) => (Math.abs(p.diff) < 1 ? "aynı" : plus(lira)(p.diff)) }, { key: "rate", title: "Oran", sort: false, right: true, width: "14%", render: (p) => <Up v={p.rate} /> }]} />
          {rows.length > 6 && <div className="fv-foot"><span>{rows.length} ürün</span><More onClick={() => setFull(!full)}>{full ? "Daha az" : "Hepsi"}</More></div>}</>}</Card>
      </Section>
    </>
  )
}

// ── Cetvel: düşük, beklenen, yüksek; herkes aynı ölçekte ──
function Scale({ list, on, pick }) {
  const [ref, { w: g, h: y }] = useSize(), tight = g < 640, L = tight ? 12 : 184, R = tight ? 12 : 128, T = 34, goal = list[0].t.target, a0 = Math.min(goal, ...list.map((x) => x.t.lo)), b0 = Math.max(goal, ...list.map((x) => x.t.hi)), pad = (b0 - a0) * 0.14, a = a0 - pad, b = b0 + pad, X = (v) => L + ((v - a) / (b - a)) * (g - L - R), h = (y - T - 8) / list.length, grid = marks(b, tight ? 3 : 5, a), digits = grid.every((v) => v % 1e8 === 0) ? 1 : 2, read = (v) => lira(v, v >= 1e9 ? digits : undefined)
  return (
    <div ref={ref} className="fv-cizgi">{g > 0 && y > 0 && <svg width={g} height={y} role="img" aria-label="Senaryoların düşük, beklenen ve yüksek satışı">
      {list.map((x, i) => x.id === on && <rect key={x.id} x={0} y={T + h * i + 3} width={g} height={h - 6} rx="14" fill="var(--fv-soft)" />)}
      {grid.map((v) => <g key={v}><line x1={X(v)} x2={X(v)} y1={T - 6} y2={y - 8} className="fv-izgara" />{Math.abs(X(v) - X(goal)) > 84 && <text x={X(v)} y={14} textAnchor="middle" className="fv-eks">{read(v)}</text>}</g>)}
      <line x1={X(goal)} x2={X(goal)} y1={T - 8} y2={y - 8} stroke="var(--ty-ink)" strokeWidth="2" strokeDasharray="2 5" strokeLinecap="round" /><text x={X(goal)} y={14} textAnchor="middle" className="s4c-h">hedef {lira(goal)}</text>
      {list.map((x, i) => { const q = T + h * i + h / 2 + (tight ? 8 : 0); return <g key={x.id}>{i > 0 && <line x1={0} x2={g} y1={T + h * i} y2={T + h * i} className="fv-izgara" />}
        <circle cx={tight ? 10 : 18} cy={tight ? T + h * i + 14 : q - 1} r="5.500" fill={x.tone} /><text x={tight ? 22 : 34} y={tight ? T + h * i + 18 : q + 4} className="s4c-ad">{x.name}{tight && ` · ${pct(x.t.odds)}`}</text>
        <rect x={X(x.t.lo)} width={Math.max(2, X(x.t.hi) - X(x.t.lo))} y={q - 10} height={20} rx="10" fill={x.tone} opacity=".2" />{!tight && <><text x={X(x.t.lo) - 9} y={q + 4.5} textAnchor="end" className="fv-eks">{lira(x.t.lo)}</text><text x={X(x.t.hi) + 9} y={q + 4.5} className="fv-eks">{lira(x.t.hi)}</text></>}
        <circle cx={X(x.t.mid)} cy={q} r="10" fill={x.tone} stroke="var(--ty-paper)" strokeWidth="3" />{!tight && <><text x={X(x.t.mid)} y={q - 17} textAnchor="middle" className="s4c-v" data-on={x.id === on || undefined}>{lira(x.t.mid)}</text><text x={g - 16} y={q - 1} textAnchor="end" className="s4c-s">{pct(x.t.odds)}</text><text x={g - 16} y={q + 16} textAnchor="end" className="fv-eks">hedefi tutturur</text></>}</g> })}
    </svg>}
      {g > 0 && list.map((x, i) => <button key={x.id} type="button" className="s4c-dug" style={{ top: T + h * i, height: h }} aria-pressed={x.id === on} aria-label={`${x.name}: beklenen ${lira(x.t.mid)}, hedefi tutturma ihtimali ${pct(x.t.odds)}`} onClick={() => pick(x.id)} />)}
    </div>
  )
}
function Ruler({ s, sift, sel, m, list, act, query, put, go }) {
  const plan = list[0], on = list.find((x) => x.id === query.sec) ?? bestOf(list) ?? plan, own = on === plan, base = own ? plan.months.map((x) => x.target) : plan.months.map((x) => x.value), diff = on.months.slice(0, m).map((x, i) => x.value - base[i]), hi = Math.max(0, ...diff), lo = Math.min(0, ...diff), span = hi - lo || 1, k = Math.max(hi, -lo) >= 1e6 ? 1e6 : 1e3
  return (
    <>
      <Card light="senaryolar" name="Hangisi hedefe yetişir?" side={<Key items={[["Olası aralık", "kutu", "var(--fv-rest)"], ["Beklenen", "nokta", "var(--ty-ink-3)"], ["Hedef", "kesik", "var(--ty-ink)"]]} />}><div className="s4c-c" style={{ height: `${list.length * 5.5 + 3}rem` }}><Scale list={list} on={on.id} pick={(id) => put({ sec: id })} /></div></Card>
      <Section name={on.name} note={on.t.gap >= 0 ? "hedefe yetişir" : `hedefe ${lira(-on.t.gap)} eksik`} side={own ? <Button size="sm" onClick={() => go("ufuk", { gorunum: "yol" })}>Hedefe yolu gör</Button> : on.isIn ? <span className="fv-tamam"><Icon of={Tick02Icon} size={14} />planda</span> : <Button size="sm" onClick={() => act.adopt(on)}>Plana al</Button>}>
        <div className={own ? "" : "fv-izg"}>
          <Card name="Aylara göre fark" side={<span className="ty-s ty-3">{own ? "hedefe" : "plana"} göre, {k === 1e6 ? "Mn" : "bin"} ₺</span>}><div className="s4c-f" style={{ "--n": m, "--sifir": `${(hi / span) * 100}%` }}>{diff.map((v, i) => <div key={i} data-e={v < 0 ? "-" : "+"} data-tip={`${monLong(i)} · ${plus(lira)(v)}`}><em style={{ "--boy": `${(Math.abs(v) / span) * 100}%` }}><i /><b>{Math.abs(v) < k / 20 ? "0" : `${v > 0 ? "+" : ""}${num(v / k, Math.abs(v) < k * 10 && m < 12 ? 1 : 0)}`}</b></em><span>{monAt(i)}</span></div>)}</div></Card>
          {!own && <Steps {...{ x: on, plan, s, sel, m, act }} />}
        </div>
      </Section>
    </>
  )
}
