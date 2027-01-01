// Senaryolar: Yan yana (aynı soru, yan yana cevaplar), Deneme masası (dört ayar, anında sonuç) ve Cetvel (hangisi hedefe yetişir).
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
import { PicName } from "../look/Pic.jsx"
import { Bar, Big, Card, Export, KEY, Key, Line, None, Page, Rows, Table, Up, bend, marks, monAt, monLong, plus, rangeOf, spanText, useLook, useSift, useUnit } from "../look/parts.jsx"
import { LEVERS, MONTHS, adoptScenario, adoptTrial, allLocked, commitLevers, dropTrial, editScenario, fmt, openProduct, readLever, recallPlan, removeScenario, saveScenario, scenarioWorld, seeker, store, tryLevers, useLive, usePlan } from "../state/index.js"
import "./Scenarios.css"

const LOOKS = [{ id: "yan", label: "Yan yana", icon: LeftToRightListBulletIcon }, { id: "deneme", label: "Deneme masası", icon: SlidersHorizontalIcon }, { id: "cetvel", label: "Cetvel", icon: RulerIcon }]
const ICON = { fiyat: Coins01Icon, kur: DollarCircleIcon, buyume: ChartIncreaseIcon, kampanya: Megaphone01Icon }
const lira = fmt("lira"), ton = fmt("ton"), same = (a, b) => LEVERS.every((l) => Math.abs((a[l.id] ?? 0) - (b[l.id] ?? 0)) < 1e-9)
const tint = (i) => `var(--sn-${(i % 5) + 1})`
const factsOf = (W, sel, m) => ({ W, t: W.total(sel, "lira", m), o: W.measures(sel, m), months: W.months(sel, "lira") })
const Odds = ({ v }) => { const n = Math.round(v * 10); return <span className="s4-sans"><span className="s1-on" aria-hidden="true">{Array.from({ length: 10 }, (_, i) => <i key={i} data-d={i < n || undefined} />)}</span>{pct(v)}</span> }

export default function Scenarios() {
  const w = usePlan(), s = store.use(), sift = useSift(), { sel } = sift, { m } = useUnit(), [look, setLook] = useLook("senaryolar", LOOKS), { query, go } = useRoute("ufuk")
  const all = useMemo(() => [{ id: "plan", name: "Plan", by: "Ömer Gümüş", levers: s.base, tone: "var(--fv-cast)", ...factsOf(w, sel, m) }, ...s.scenarios.map((x, i) => ({ ...x, tone: tint(i), isIn: s.adopted === x.id && same(x.levers, s.base), ...factsOf(scenarioWorld(x, s), sel, m) }))], [w, s, m, JSON.stringify(sel)]) // eslint-disable-line
  const named = all.filter((x) => x.id !== "plan" && sift.q && sift.hit(x.name, x.by)), list = named.length ? [all[0], ...named] : all, locked = allLocked(s), put = (patch) => go("senaryolar", { ...query, ...patch }, { replace: true })
  const act = {
    adopt: (x) => { const undo = adoptScenario(x.id); if (undo) toast(`${x.name} plana alındı`, { undo }) },
    edit: (x) => { commitLevers(x.levers); setLook("deneme", { sec: x.id }) },
    copy: (x) => { const { undo } = saveScenario(`${x.name} 2`, x.levers, x.extra); toast("Kopyalandı", { undo }) },
    drop: (x) => toast(`${x.name} silindi`, { undo: removeScenario(x.id) }),
    fresh: () => { dropTrial(); setLook("deneme", { sec: undefined }) },
  }
  const columns = [{ title: "Senaryo", key: "name", width: 22 }, { title: "Hazırlayan", key: "by", width: 20 }, ...LEVERS.map((l) => ({ title: l.label, get: (x) => readLever(l, x.levers[l.id] ?? 0), width: 12 })), { title: "Satış", get: (x) => x.t.mid, format: "#,##0" }, { title: "Kâr", get: (x) => x.o.kar, format: "#,##0" }, { title: "Marj", get: (x) => x.o.marj, format: "0.0%" }, { title: "Hedefe göre", get: (x) => x.t.gap, format: "#,##0" }, { title: "Hedefi tutturma", get: (x) => x.t.odds, format: "0%" }]
  const View = { yan: Sides, deneme: Desk, cetvel: Ruler }[look]
  return (
    <Page name="Senaryolar" sub={spanText(m)} looks={LOOKS} look={look} onLook={setLook} acts={<>{locked && <Button icon={SquareUnlock02Icon} tip="Bütün aylar kilitli, senaryo rakamı oynatmaz" onClick={() => toast("Kilitler açıldı", { undo: recallPlan() })}>Kilitleri aç</Button>}<Export file="Senaryolar" columns={columns} rows={all} />{look !== "deneme" && <Button kind="ink" icon={Add01Icon} onClick={act.fresh}>Yeni senaryo</Button>}</>}
      bar={<Bar sift={sift} unit={false} placeholder={look === "deneme" ? "Ürün ya da aile ara" : "Senaryo, kişi ya da ürün ara"} />}>
      <View {...{ w, s, sift, sel, m, all, list, act, query, put, setLook }} />
    </Page>
  )
}

// ── Yan yana: her satır bir soru, en iyi cevap işaretli ──
function Small({ x, plan, top }) { const X = (i) => 3 + (i / 11) * 204, Y = (v) => 60 - ((v - top * 0.4) / (top * 0.6)) * 54, c = (ms) => bend(ms.map((a, i) => [X(i), Y(a.value)])); return <svg viewBox="0 0 210 64" preserveAspectRatio="none" className="s4a-mini" aria-hidden="true"><path d={`${c(x.months)}L207 64L3 64Z`} fill={x.tone} opacity=".1" />{x.id !== "plan" && <path d={c(plan.months)} fill="none" stroke="var(--ty-ink-4)" strokeWidth="1.800" strokeDasharray="3 3" />}<path d={c(x.months)} fill="none" stroke={x.tone} strokeWidth="2.400" strokeLinecap="round" /></svg> }
function Sides({ s, list, act }) {
  const plan = list[0], top = Math.max(...list.flatMap((x) => x.months.map((a) => a.value))), many = list.length > 1
  const rows = [["Satış", (x) => x.t.mid, lira, true], ["Kâr", (x) => x.o.kar, lira, true], ["Marj", (x) => x.o.marj, (v) => pct(v, 1)], ["Miktar", (x) => x.o.ton, ton, true], ["Hedefe göre", (x) => x.t.gap, plus(lira)], ["Hedefi tutturma", (x) => x.t.odds, (v) => <Odds v={v} />]]
  return (
    <Card className="s4a" light="senaryolar"><div className="s4a-kay"><table style={{ minWidth: `${9 + list.length * 12.5}rem`, "--n": list.length }}>
      <colgroup><col style={{ width: "9.5rem" }} />{list.map((x) => <col key={x.id} />)}</colgroup>
      <thead><tr><th />{list.map((x) => <th key={x.id} scope="col" data-p={x.id === "plan" || undefined} data-light={`isik-${x.id}`}><div className="s4a-ad"><i style={{ background: x.tone }} /><b>{x.name}</b>{x.id === "plan" ? <em>şu an</em> : <Menu label={x.name} align="end" items={[{ id: "kopya", label: "Kopyala", icon: Copy01Icon, run: () => act.copy(x) }, { id: "sil", label: "Sil", icon: Delete02Icon, tone: "bad", run: () => act.drop(x) }]}><Button kind="ghost" size="sm" icon={MoreVerticalIcon} tip="Diğer" /></Menu>}</div><p><Face name={x.by} size={20} />{x.by}</p><Small x={x} plan={plan} top={top} /></th>)}</tr></thead>
      <tbody>
        <tr className="s4a-bas"><td>Varsayım</td>{list.map((x) => <td key={x.id} data-p={x.id === "plan" || undefined} />)}</tr>
        {LEVERS.map((l) => <tr key={l.id}><td><span className="s4a-k"><Icon of={ICON[l.id]} size={16} />{l.label}</span></td>{list.map((x) => <td key={x.id} data-p={x.id === "plan" || undefined}>{x.levers[l.id] ? <span className="s4a-v">{readLever(l, x.levers[l.id])}</span> : <span className="ty-3">aynı</span>}</td>)}</tr>)}
        <tr className="s4a-bas"><td>Sonuç</td>{list.map((x) => <td key={x.id} data-p={x.id === "plan" || undefined} />)}</tr>
        {rows.map(([name, get, write, diff]) => { const best = Math.max(...list.map(get)); return <tr key={name} className="s4a-son"><td>{name}</td>{list.map((x) => { const v = get(x), win = many && v === best; return <td key={x.id} data-p={x.id === "plan" || undefined}><span><b>{write(v)}</b>{diff && x.id !== "plan" && <Up v={v / get(plan) - 1} />}{win && <em><Icon of={Tick02Icon} size={12} /><span>en iyi</span></em>}</span></td> })}</tr> })}
      </tbody>
      <tfoot><tr><td />{list.map((x) => <td key={x.id} data-p={x.id === "plan" || undefined}>{x.id === "plan" ? <span className="ty-3">{s.round.step > 0 ? "Onayda" : "Taslak"}</span> : <>{x.isIn ? <span className="s4a-in"><Icon of={Tick02Icon} size={14} />planda</span> : <Button kind="ink" size="sm" onClick={() => act.adopt(x)}>Plana al</Button>}<Button kind="ghost" size="sm" icon={PencilEdit02Icon} onClick={() => act.edit(x)}>Düzenle</Button></>}</td>)}</tr></tfoot>
    </table></div></Card>
  )
}

// ── Deneme masası: solda dört ayar, sağda cevabı ──
function Save({ onSave, name: first }) {
  const box = useRef(null), [open, show] = useState(false), [name, setName] = useState(first), done = () => { show(false); onSave(name) }
  return <span ref={box}><Button kind="ink" onClick={() => { setName(first); show(!open) }}>Kaydet</Button><Pop anchor={box} open={open} onClose={() => show(false)} align="end" pad label="Senaryoyu kaydet" width="17rem"><form className="fv-event" onSubmit={(e) => { e.preventDefault(); done() }}><Field label="Ad"><Input value={name} onChange={setName} autoFocus /></Field><Button kind="ink" type="submit">Kaydet</Button></form></Pop></span>
}
function Desk({ s, sift, sel, m, all, query, put, act }) {
  const live = useLive(), plan = all[0], from = all.find((x) => x.id === query.sec && x.id !== "plan"), { levers } = live, D = from?.extra?.length ? scenarioWorld({ levers, extra: from.extra }, s) : live.w, now = useMemo(() => factsOf(D, sel, m), [D, m, JSON.stringify(sel)]), moved = !same(levers, s.base) || !!from?.extra?.length // eslint-disable-line
  const band = useMemo(() => (live.dragging ? undefined : rangeOf(D, sel, "lira")), [D, live.dragging, JSON.stringify(sel)]), [at, setAt] = useState(null), P = live.plan // eslint-disable-line
  const old = useMemo(() => Object.fromEntries(P.products("lira", m, sel.region).map((p) => [p.code, p])), [P, m, sel.region]), rows = D.products("lira", m, sel.region).filter(sift.has).map((p) => ({ ...p, was: old[p.code].value, diff: p.value - old[p.code].value, rate: p.value / old[p.code].value - 1 }))
  const kpi = [["Satış", now.t.mid, plan.t.mid], ["Kâr", now.o.kar, plan.o.kar]], low = Math.min(...now.months.slice(0, m).flatMap((x, i) => [x.value, x.target, plan.months[i].value])) * 0.8, short = now.t.mid < now.t.target * 0.9995
  const set = (x) => { commitLevers(x.levers); put({ sec: x.id }) }, reset = () => { dropTrial(); put({ sec: undefined }) }
  const save = (name) => { const { id, undo } = saveScenario(name, levers, from?.extra ?? []); put({ sec: id }); toast(`${name} kaydedildi`, { undo }) }
  const reach = () => { const l = seeker({ levers, extra: from?.extra ?? [] }, s, sel, "lira", m)(now.t.target * 1.0005); toast("Ayarlar hedefe uydu", { undo: commitLevers(l) }) }
  let n = 1; while (s.scenarios.some((x) => x.name === `Senaryo ${n}`)) n++
  // Senaryo seçili gelindiyse ve masada deneme yoksa ayarları onunki olur
  useEffect(() => { if (from && same(levers, s.base) && !same(from.levers, s.base)) commitLevers(from.levers); return () => tryLevers(null) }, [from?.id]) // eslint-disable-line
  return (
    <div className="s4b">
      <Card name="Ne değişsin?" light="kollar" side={moved && <Button kind="ghost" size="sm" icon={RefreshIcon} onClick={reset}>Sıfırla</Button>}>
        <div className="s4b-l">{LEVERS.map((l) => <div key={l.id} className="s4b-ay"><header><span><Icon of={ICON[l.id]} size={18} />{l.label}</span><b data-d={levers[l.id] ? "" : undefined}>{readLever(l, levers[l.id])}</b></header><Slider value={levers[l.id]} min={l.min} max={l.max} step={l.step} origin={0} mark={s.base[l.id] || undefined} onChange={(v) => tryLevers({ [l.id]: v })} onCommit={(v) => commitLevers({ [l.id]: v })} label={l.label} format={(v) => readLever(l, v)} /><footer><span>{readLever(l, l.min)}</span><span>{readLever(l, l.max)}</span></footer></div>)}</div>
        {short && <div className="s4b-git"><Button kind="light" onClick={reach}><Orb size={18} follow={false} />Hedefe götür</Button></div>}
        <div className="s4b-h"><h4>Hazır başlangıç</h4><div>{all.slice(1).map((x) => <button key={x.id} type="button" className="fv-hap" aria-pressed={from?.id === x.id} onClick={() => set(x)}><i style={{ background: x.tone }} />{x.name}</button>)}</div></div>
      </Card>
      <div className="s4b-r">
        <div className="fv-kpi" aria-live="polite">{kpi.map(([name, v, p]) => <div key={name}><label>{name}</label><Big>{lira(v)}</Big><p>{moved ? <><Up v={v / p - 1} /> {plus(lira)(v - p)}</> : "planla aynı"}</p></div>)}<div><label>Hedefe göre</label><Big>{plus(lira)(now.t.gap)}</Big><p>hedef {lira(now.t.target)}</p></div><div><label>Hedefi tutturma</label><strong>{pct(now.t.odds)}</strong><p>planda {pct(plan.t.odds)}</p></div></div>
        <Card name={from ? from.name : "Plan ve deneme"} side={<><Key items={[["Deneme", "", "var(--fv-cast)"], KEY.band, ["Plan", "", "var(--ty-ink-3)"], KEY.goal]} />{moved && <span className="s4b-son">{from && !same(from.levers, levers) && <Button size="sm" onClick={() => toast(`${from.name} güncellendi`, { undo: editScenario(from.id, { levers }) })}>Güncelle</Button>}<Button size="sm" onClick={() => (from && same(from.levers, levers) ? act.adopt(from) : toast("Deneme plana alındı", { undo: adoptTrial() }))}>Plana al</Button><Save key={n} name={from ? `${from.name} 2` : `Senaryo ${n}`} onSave={save} /></span>}</>}>
          <Line months={plan.months} m={m} band={band} extra={now.months.map((x) => x.value)} past={false} floor={low} days={false} at={at} onAt={setAt} f={lira} card={(i) => <><h4>{monLong(i)} {MONTHS[i].date.getFullYear()}</h4><Rows items={[["Deneme", lira(now.months[i].value), "t"], ["Plan", lira(plan.months[i].value), "p"], ["Hedef", lira(plan.months[i].target), "h"]]} /></>} /></Card>
        <Card name="En çok etkilenen ürünler" side={<span className="ty-s ty-3">{rows.length} ürün</span>}>{rows.length ? <Table dense label="Etkilenen ürünler" rows={rows} id={(p) => p.code} onPick={(p) => openProduct(p.code, sel.region)} sortBy={["diff", -1]} columns={[{ key: "name", title: "Ürün", width: "36%", render: (p) => <PicName p={p} s={28} /> }, { key: "was", title: "Planda", right: true, width: "15%", render: (p) => lira(p.was) }, { key: "value", title: "Denemede", right: true, width: "16%", render: (p) => <b>{lira(p.value)}</b> }, { key: "diff", title: "Fark", right: true, width: "18%", render: (p) => (Math.abs(p.diff) < 1 ? "aynı" : plus(lira)(p.diff)) }, { key: "rate", title: "Oran", right: true, width: "15%", render: (p) => <Up v={p.rate} /> }]} /> : <None onClear={sift.clear} />}</Card>
      </div>
    </div>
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
        <circle cx={X(x.t.mid)} cy={q} r="10" fill={x.tone} stroke="var(--ty-paper)" strokeWidth="3" />{!tight && <><text x={X(x.t.mid)} y={q - 17} textAnchor="middle" className="s4c-v">{lira(x.t.mid)}</text><text x={g - 16} y={q - 1} textAnchor="end" className="s4c-s">{pct(x.t.odds)}</text><text x={g - 16} y={q + 16} textAnchor="end" className="fv-eks">hedefi tutturur</text></>}</g> })}
    </svg>}
      {g > 0 && list.map((x, i) => <button key={x.id} type="button" className="s4c-dug" style={{ top: T + h * i, height: h }} aria-pressed={x.id === on} aria-label={`${x.name}: beklenen ${lira(x.t.mid)}, hedefi tutturma ihtimali ${pct(x.t.odds)}`} onClick={() => pick(x.id)} />)}
    </div>
  )
}
function Ruler({ m, list, act, query, put }) {
  const plan = list[0], on = list.find((x) => x.id === query.sec) ?? [...list.slice(1)].sort((a, b) => b.t.odds - a.t.odds)[0] ?? plan, own = on === plan, base = own ? plan.months.map((x) => x.target) : plan.months.map((x) => x.value), diff = on.months.slice(0, m).map((x, i) => x.value - base[i]), hi = Math.max(0, ...diff), lo = Math.min(0, ...diff), span = hi - lo || 1, dk = on.o.kar - plan.o.kar, k = Math.max(hi, -lo) >= 1e6 ? 1e6 : 1e3
  const verdict = `${on.t.gap >= 0 ? "Hedefe yetişir" : `Hedefe ${lira(-on.t.gap)} eksik kalır`}${own || Math.abs(dk) < 1e5 ? "." : `, kâr ${lira(Math.abs(dk))} ${dk > 0 ? "artar" : "azalır"}.`}`
  return (
    <div className="s4c">
      <Card className="s4c-u" light="senaryolar" name="Hangisi hedefe yetişir?" side={<Key items={[["Olası aralık", "kutu", "var(--fv-rest)"], ["Beklenen", "nokta", "var(--ty-ink-3)"], ["Hedef", "kesik", "var(--ty-ink)"]]} />}><div className="s4c-c"><Scale list={list} on={on.id} pick={(id) => put({ sec: id })} /></div></Card>
      <Card name={<span className="s4c-t"><i style={{ background: on.tone }} />{on.name}, aylara göre fark</span>} side={<span className="ty-s ty-3">{own ? "hedefe" : "plana"} göre, {k === 1e6 ? "Mn" : "bin"} ₺</span>}><div className="s4c-f" style={{ "--n": m, "--sifir": `${(hi / span) * 100}%` }}>{diff.map((v, i) => <div key={i} data-e={v < 0 ? "-" : "+"} data-tip={`${monLong(i)} · ${plus(lira)(v)}`}><em><i style={{ height: `${(Math.abs(v) / span) * 100}%` }}><b>{Math.abs(v) < k / 20 ? "0" : `${v > 0 ? "+" : ""}${num(v / k, Math.abs(v) < k * 10 ? 1 : 0)}`}</b></i></em><span>{monAt(i)}</span></div>)}</div></Card>
      <Card className="s4c-y" name={on.name}>
        <ul>{LEVERS.map((l) => <li key={l.id}><Icon of={ICON[l.id]} size={16} />{l.label}<b>{on.levers[l.id] ? readLever(l, on.levers[l.id]) : "aynı"}</b></li>)}</ul>
        <div className="s4c-k"><div><label>Satış</label><b>{lira(on.t.mid)}</b>{!own && <Up v={on.t.mid / plan.t.mid - 1} />}</div><div><label>Kâr</label><b>{lira(on.o.kar)}</b>{!own && <Up v={on.o.kar / plan.o.kar - 1} />}</div></div>
        <p className="s4c-o"><Orb size={28} /><span>{verdict}</span></p>
        <div className="s2a-alt">{own ? <Button kind="ink" onClick={act.fresh}>Yeni senaryo dene</Button> : <>{on.isIn ? <span className="s4a-in"><Icon of={Tick02Icon} size={14} />planda</span> : <Button kind="ink" onClick={() => act.adopt(on)}>Plana al</Button>}<Button onClick={() => act.edit(on)}>Masada dene</Button></>}</div>
      </Card>
    </div>
  )
}
