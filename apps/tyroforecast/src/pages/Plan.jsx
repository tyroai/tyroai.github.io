// Plan: Defter (tablo gibi doldurulur), On iki kart (ay ay) ve Onay masası (kimde, ne değişti, ne eksik).
import { useMemo, useRef, useState } from "react"
import Alert02Icon from "@hugeicons/core-free-icons/Alert02Icon"
import ArrowTurnBackwardIcon from "@hugeicons/core-free-icons/ArrowTurnBackwardIcon"
import Calendar03Icon from "@hugeicons/core-free-icons/Calendar03Icon"
import CheckmarkBadge01Icon from "@hugeicons/core-free-icons/CheckmarkBadge01Icon"
import FileExportIcon from "@hugeicons/core-free-icons/FileExportIcon"
import GridViewIcon from "@hugeicons/core-free-icons/GridViewIcon"
import PencilEdit02Icon from "@hugeicons/core-free-icons/PencilEdit02Icon"
import SquareLock02Icon from "@hugeicons/core-free-icons/SquareLock02Icon"
import SquareUnlock02Icon from "@hugeicons/core-free-icons/SquareUnlock02Icon"
import Table01Icon from "@hugeicons/core-free-icons/Table01Icon"
import Tick02Icon from "@hugeicons/core-free-icons/Tick02Icon"
import { Button, Face, Icon, Segmented, Select, day, pct, toast, usePhone, useRoute } from "@tyro/ui"
import { Pic } from "../look/Pic.jsx"
import { Bar, Card, Goal, KEY, Key, Line, None, Page, State, Table, Up, monAt, monLong, plus, useLook, useSift, useUnit } from "../look/parts.jsx"
import { QTY } from "../sets/index.js"
import { exportPlan } from "../state/commands.js"
import { CHAIN, FAMILIES, ITEMS, MONTHS, PRODUCTS, WHY, approveNext, clearCell, editCell, editCells, fillMonth, fixesOf, followCalendar, planWorld, recallPlan, refocus, shortFamily, store, toggleLock, tryCells, usePlan } from "../state/index.js"
import { EditPop, cellText } from "./Plan.Edit.jsx"
import "./Plan.css"

const LOOKS = [{ id: "defter", label: "Defter", icon: Table01Icon }, { id: "kart", label: "On iki kart", icon: GridViewIcon }, { id: "onay", label: "Onay masası", icon: CheckmarkBadge01Icon }]
const SHOW = [{ id: "acik", label: "Hedefin altında" }, { id: "elle", label: "Elle değişenler" }]
const low = (x, t = 0.03) => x.value - x.target < -x.target * t, first = (p) => p.name.split(" ")[0]

export default function Plan() {
  const w = usePlan(), s = store.use(), sift = useSift(), { unit, f } = useUnit(), [look, setLook] = useLook("plan", LOOKS), { query, go } = useRoute("ufuk"), show = SHOW.some((o) => o.id === query.goster) ? query.goster : null, put = (patch) => go("plan", { ...query, ...patch }, { replace: true })
  const [edit, setEdit] = useState(null), last = useRef(WHY[0]), base = w.ledger(unit)
  // Yazarken bütün sayfa taslak dünyayı gösterir: hücre, toplam ve hedef farkı birlikte oynar
  const live = useMemo(() => { if (!edit?.value) return w; const had = base[edit.i].cells[edit.q]; return !had.edit && Math.abs(edit.value / had.value - 1) < 0.0006 ? w : tryCells(w, edit.month, { [edit.family]: w.factorFor(edit.month, edit.family, edit.value, unit) }) }, [w, edit?.month, edit?.family, edit?.value, unit]) // eslint-disable-line
  const ledger = live.ledger(unit), total = live.sums({}, unit, 12), home = (i, q) => refocus(`[data-c="${i}|${q}"]`)
  const closed = (i) => toast(`${monLong(i)} kilitli`, { action: { label: "Kilidi aç", run: () => act.lock(i) } })
  const act = {
    lock: (i) => toast(s.locks[base[i].key] ? `${monLong(i)} açıldı` : `${monLong(i)} kilitlendi`, { undo: toggleLock(base[i].key) }),
    open: (i, q, el, typed) => { if (s.locks[base[i].key]) { closed(i); return } const c = base[i].cells[q]; setEdit({ i, q, month: base[i].key, family: FAMILIES[q], value: c.value, el: { current: el }, typed, why: c.edit?.why ?? last.current }) },
    fill: (i) => { const m = base[i]; if (s.locks[m.key]) { closed(i); return } const k = fillMonth(w, m.key, unit); if (!k) { toast(`${monLong(i)} açığı ${f(-m.gap)}, elle kapatılmalı`); return } toast(`${monLong(i)} hedefe ulaştı`, { undo: editCells(m.key, k, "Hedef açığı", "Açık kapatma") }) },
    clear: (i, q) => { setEdit(null); home(i, q); toast("Sisteme döndü", { undo: clearCell(base[i].key, FAMILIES[q]) }) },
  }
  const apply = (why) => { const e = edit; setEdit(null); if (!e) return; home(e.i, e.q); const c = base[e.i].cells[e.q]; if (!e.value || (Math.abs(e.value / c.value - 1) < 0.0006 && (c.edit?.why ?? why) === why)) return; last.current = why; const undo = editCell(e.month, e.family, w.factorFor(e.month, e.family, e.value, unit), why); if (undo) toast(`${monLong(e.i)}, ${shortFamily(e.family)}: ${f(planWorld().ledger(unit)[e.i].cells[e.q].value)}`, { undo }) }
  const kin = FAMILIES.map((x, q) => ({ family: x, q })).filter(({ family, q }) => (!sift.sel.family || sift.sel.family === family) && PRODUCTS.some((p) => p.family === family && sift.has(p)) && (!show || look === "kart" || (show === "elle" ? base.some((m) => m.cells[q].edit) : base.some((m) => low(m.cells[q], 0.05) && !s.locks[m.key]))))
  const { step } = s.round, done = step >= CHAIN.length, sign = () => { const undo = approveNext(); if (undo) toast(step === 0 ? "Onaya gönderildi" : step + 1 === CHAIN.length ? "Plan onaylandı, aylar kilitlendi" : `${first(CHAIN[step].person)} onayladı`, { undo }) }
  const View = { defter: Book, kart: Cards, onay: Desk }[look], cell = edit && base[edit.i].cells[edit.q]
  return (
    <Page name="Plan" sub={MONTHS[0].date.getFullYear()} looks={LOOKS} look={look} onLook={setLook}
      acts={<>{look === "onay" && step > 0 && <Button icon={ArrowTurnBackwardIcon} onClick={() => toast("Plan geri çekildi", { undo: recallPlan() })}>Geri çek</Button>}<Button icon={FileExportIcon} onClick={exportPlan}>Dışa aktar</Button>{done ? <span className="s4a-in"><Icon of={Tick02Icon} size={14} />Onaylandı</span> : look === "onay" ? <Button kind="ink" onClick={sign}>{step ? `${first(CHAIN[step].person)} olarak onayla` : "Onaya gönder"}</Button> : <Button kind="ink" onClick={() => setLook("onay")}>{step ? "Onay durumu" : "Onaya gönder"}</Button>}</>}
      bar={<Bar sift={{ ...sift, clear: () => go("plan", { gorunum: query.gorunum }, { replace: true }), dirty: sift.dirty || !!show }} show={["aile"]} placeholder="Aile ya da ürün ara" months={false} extra={<>{look !== "onay" && <Select label="Göster" all="Hepsi" options={SHOW} value={show} onChange={(v) => put({ goster: v ?? undefined })} />}{!s.byCalendar && look !== "onay" && <Button size="sm" icon={Calendar03Icon} tip="Aylık hedefi bu yılın bayramlarına göre dağıt" onClick={() => toast("Hedef takvime uydu", { undo: followCalendar() })}>Hedefi takvime uydur</Button>}</>} />}>
      <View {...{ w, s, unit, f, ledger, base, total, kin, act, edit, show, query, put, setLook, sift, step, done, sign }} />
      {edit && <EditPop key={`${edit.i}|${edit.q}`} el={edit.el} title={`${monLong(edit.i)}, ${shortFamily(edit.family)}`} unit={unit} cell={cell} value={edit.value ?? cell.value} typed={edit.typed} why={edit.why} onValue={(value) => setEdit((e) => e && { ...e, value })} onApply={apply} onCancel={() => { const e = edit; setEdit(null); home(e.i, e.q) }} onReset={() => act.clear(edit.i, edit.q)} />}
    </Page>
  )
}

// ── Defter ──
const KEYS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }
function Book({ s, unit, f, ledger, total, kin, act, edit, sift, put }) {
  const [at, setAt] = useState([0, kin[0]?.q ?? 0]), box = useRef(null), L = ledger.map((m) => s.locks[m.key]), peak = Math.max(...ledger.map((m) => Math.abs(m.gap)), 1e-9), text = (v) => cellText(unit, v), sign = (v) => `${v > 0 ? "+" : "−"}${text(Math.abs(v))}`
  const keys = (e) => { const c = e.target.dataset?.c; if (!c) return; const [i, q] = c.split("|").map(Number), d = KEYS[e.key]; if (d) { e.preventDefault(); const r = kin.findIndex((x) => x.q === q), n = [Math.min(11, Math.max(0, i + d[0])), kin[Math.min(kin.length - 1, Math.max(0, r + d[1]))].q]; setAt(n); box.current.querySelector(`[data-c="${n.join("|")}"]`)?.focus() } else if (/^\d$/.test(e.key) && !e.metaKey && !e.ctrlKey) { e.preventDefault(); act.open(i, q, e.target, e.key) } else if ((e.key === "Backspace" || e.key === "Delete") && ledger[i].cells[q].edit && !L[i]) { e.preventDefault(); act.clear(i, q) } }
  const inside = kin.some((x) => x.q === at[1]) ? at : [at[0], kin[0]?.q]
  if (!kin.length) return <Card><None onClear={() => { sift.clear(); put({ goster: undefined, ara: undefined, aile: undefined }) }} /></Card>
  return (
    <Card className="s5a" light="defter" name={<span className="ty-s ty-3">{unit === "ton" ? QTY.name : "milyon ₺"}, hücreye bas ve yaz</span>} side={<Key items={[["Hedefin altında", "kutu", "var(--fv-neg-wash)"], ["Elle değişti", "nokta", "var(--fv-cast)"], ["Kilitli", "kutu", "var(--fv-track)"]]} />}>
      <div className="s5a-kay" ref={box} onKeyDown={keys}><table>
        <colgroup><col style={{ width: "11rem" }} />{ledger.map((m) => <col key={m.key} />)}<col style={{ width: "5.25rem" }} /><col style={{ width: "5rem" }} /></colgroup>
        <thead><tr><th scope="col">Aile</th>{ledger.map((m, i) => <th key={m.key} scope="col" data-k={L[i] || undefined}><button type="button" aria-pressed={!!L[i]} aria-label={`${monLong(i)}: ${L[i] ? "kilidi aç" : "kilitle"}`} data-tip={L[i] ? "Kilidi aç" : "Ayı kilitle"} onClick={() => act.lock(i)}>{monAt(i)}<Icon of={L[i] ? SquareLock02Icon : SquareUnlock02Icon} size={12} /></button></th>)}<th scope="col">Yıl</th><th scope="col">Hedefe</th></tr></thead>
        <tbody>{kin.map(({ family, q }) => { const row = ledger.map((m) => m.cells[q]), v = row.reduce((a, x) => a + x.value, 0), t = row.reduce((a, x) => a + x.target, 0); return <tr key={family}><th scope="row"><span className="s3a-ad"><Pic family={family} s={28} /><span>{family}</span></span></th>
          {row.map((x, i) => <td key={i} data-k={L[i] || undefined} data-a={low(x, 0.05) && !L[i] ? "" : undefined} data-e={x.edit ? "" : undefined} data-sec={edit?.i === i && edit?.q === q ? "" : undefined}><button type="button" data-c={`${i}|${q}`} data-light={`ay-${ledger[i].key}-${q}`} tabIndex={inside[0] === i && inside[1] === q ? 0 : -1} aria-label={`${monLong(i)}, ${family}: ${f(x.value)}, hedef ${f(x.target)}${x.edit ? `, ${x.edit.by}: ${x.edit.why}` : ""}`} data-tip={x.edit ? `${x.edit.why} · ${x.edit.by}` : `hedef ${f(x.target)}`} onFocus={() => setAt([i, q])} onClick={(e) => act.open(i, q, e.currentTarget)}>{text(x.value)}</button></td>)}
          <td><b>{text(v)}</b></td><td className={v < t ? "s5-eksi" : "s5-arti"}>{sign(v - t)}</td></tr> })}</tbody>
        <tfoot>
          <tr><th scope="row">Toplam</th>{ledger.map((m, i) => <td key={m.key} data-k={L[i] || undefined}><b>{text(m.value)}</b></td>)}<td data-light="rakam"><b>{text(total.mid)}</b></td><td className={total.gap < 0 ? "s5-eksi" : "s5-arti"}>{sign(total.gap)}</td></tr>
          <tr className="s5a-h"><th scope="row">Hedef</th>{ledger.map((m, i) => <td key={m.key} data-k={L[i] || undefined}>{text(m.target)}</td>)}<td>{text(total.target)}</td><td /></tr>
          <tr className="s5a-c"><th scope="row">Hedefe göre</th>{ledger.map((m, i) => { const n = m.gap < 0, can = n && !L[i] && -m.gap > m.target * 0.002, body = <><i data-t={n ? "-" : "+"} style={{ height: `${Math.max(3, (Math.abs(m.gap) / peak) * 26)}px` }} /><span data-t={n ? "-" : "+"}>{sign(m.gap)}</span></>; return <td key={m.key} data-k={L[i] || undefined}>{can ? <button type="button" data-tip="Açığı kapat" aria-label={`${monLong(i)}: ${f(-m.gap)} eksik, açığı kapat`} onClick={() => act.fill(i)}>{body}</button> : body}</td> })}<td /><td /></tr>
        </tfoot>
      </table></div>
    </Card>
  )
}

// ── On iki kart ──
function Cards({ s, f, ledger, kin, act, query, put, show }) {
  const phone = usePhone(), L = (m) => s.locks[m.key], fits = (m) => !show || (show === "elle" ? m.cells.some((c) => c.edit) : low(m) && !L(m)), auto = ledger.findIndex((m) => !L(m) && low(m)), asked = ledger.findIndex((m) => m.key === query.ay), i = asked >= 0 ? asked : Math.max(0, auto), m = ledger[i], lock = L(m)
  const part = (x) => (kin.length === FAMILIES.length ? x : kin.reduce((a, { q }) => ({ value: a.value + x.cells[q].value, target: a.target + x.cells[q].target }), { value: 0, target: 0 })), list = ledger.map((x, k) => ({ x, k, t: part(x) })).filter(({ x }) => fits(x)), cells = kin.map(({ q }) => ({ ...m.cells[q], q })).sort((a, b) => b.value - a.value), peak = Math.max(...cells.map((c) => Math.max(c.value, c.target)), 1e-9), now = part(m), edits = cells.filter((c) => c.edit)
  return (
    <div className="s5b">
      {list.length ? <div className="s5b-i" data-light="ay">{list.map(({ x, k, t }) => { const gap = t.value - t.target, n = x.cells.filter((c) => c.edit).length, [tone, word] = L(x) ? ["bos", "Kilitli"] : low(t) ? ["kotu", plus(f)(gap)] : gap < -t.target * 0.01 ? ["uyari", plus(f)(gap)] : ["iyi", "Hedefte"]; return (
        <button key={x.key} type="button" aria-pressed={k === i} data-k={L(x) || undefined} data-light={`ay-${x.key}`} onClick={() => put({ ay: x.key })}>
          <header><b>{monLong(k)}</b>{L(x) ? <Icon of={SquareLock02Icon} size={16} /> : n ? <span className="s5b-e" data-tip={`${n} elle değişiklik`}><Icon of={PencilEdit02Icon} size={13} />{n}</span> : null}</header>
          <strong>{f(t.value)}</strong><Goal v={t.value} h={t.target} full={1.12} bad={tone === "kotu"} /><p><span>hedef {f(t.target)}</span><State t={tone}>{word}</State></p></button>) })}</div> : <Card><None onClear={() => put({ goster: undefined })}>{show === "elle" ? "Elle değişen ay yok" : "Hedefin altında ay yok"}</None></Card>}
      <Card className="s5b-y" name={`${monLong(i)} ${m.date.getFullYear()}`} side={<Button size="sm" icon={lock ? SquareLock02Icon : SquareUnlock02Icon} onClick={() => act.lock(i)}>{lock ? "Kilidi aç" : "Kilitle"}</Button>}>
        <div className="s5b-t"><strong>{f(now.value)}</strong><span>hedef {f(now.target)}</span>{kin.length === FAMILIES.length && <Up v={m.value / m.last - 1} />}</div>
        <ul>{cells.map((c) => <li key={c.family}><button type="button" data-c={`${i}|${c.q}`} aria-label={`${c.family}: ${f(c.value)}, hedef ${f(c.target)}, düzenle`} onClick={(e) => act.open(i, c.q, e.currentTarget)}><Pic family={c.family} s={28} /><span><b>{c.family}</b><i><u style={{ width: `${(c.value / peak) * 96}%` }} data-e={c.edit ? "" : undefined} /><s style={{ left: `${(c.target / peak) * 96}%` }} /></i></span><em><b>{f(c.value)}</b><small data-t={c.gap < 0 ? "-" : "+"}>{plus(f)(c.gap)}</small></em></button></li>)}</ul>
        {edits[0] && <div className="s5b-n"><Face name={edits[0].edit.by} size={30} /><span><b>{shortFamily(edits[0].family)}, {edits[0].edit.why.toLocaleLowerCase("tr")}</b><small>{edits[0].edit.by}, sistem {f(edits[0].sistem)}</small></span>{!phone && <Button size="sm" kind="ghost" icon={PencilEdit02Icon} tip="Düzenle" onClick={(e) => act.open(i, edits[0].q, e.currentTarget)} />}</div>}
        {!lock && m.gap < -m.target * 0.002 && <div className="s5b-k"><Button kind="light" onClick={() => act.fill(i)}>{f(-m.gap)} açığı kapat</Button></div>}
      </Card>
    </div>
  )
}

// ── Onay masası ──
function Desk({ w, s, f, unit, ledger, total, kin, step, done, setLook }) {
  const [tab, setTab] = useState("elle"), hit = (x) => kin.some((k) => k.family === x), edits = ledger.flatMap((m, i) => m.cells.map((c, q) => ({ ...c, i, q })).filter((c) => c.edit && hit(c.family))), events = (kind) => s.events.filter((e) => e.kind === kind && (kin.length === FAMILIES.length || hit(e.family ?? ITEMS.find((p) => p.code === e.code)?.family))), camps = events("kampanya"), hikes = events("zam"), fixes = fixesOf(w).length
  const short = ledger.filter((m) => low(m) && !s.locks[m.key]), open = ledger.filter((m) => !s.locks[m.key]).length, worst = ledger.map((m, i) => ({ ...m, i })).filter((m) => m.gap < 0).sort((a, b) => a.gap - b.gap).slice(0, 4), floor = Math.min(...ledger.flatMap((m) => [m.value, m.target])) * 0.8, months = w.months({}, unit), [at, setAt] = useState(null), lira = f.lira
  const checks = [
    [!short.length, short.length ? `${short.length} ay hedefin %3 altında` : "Bütün aylar hedefe yakın", "Bak", () => setLook("kart", { goster: "acik" })],
    [s.byCalendar, s.byCalendar ? "Hedef bu yılın bayramlarında" : "Hedef geçen yılın bayramlarında", "Uydur", () => toast("Hedef takvime uydu", { undo: followCalendar() })],
    [!fixes, fixes ? `${fixes} ürünün tahmini düzeltilebilir` : "Bütün tahminler düzeltildi", "Bak", () => { window.location.hash = "#/isabet" }],
    [true, open ? `${open} ay son onayda kilitlenir` : "Bütün aylar kilitli"],
  ]
  const scope = (e) => [e.code ? ITEMS.find((p) => p.code === e.code)?.name : e.family ?? "Bütün ürünler", e.region].filter(Boolean).join(", "), face = (name) => <span className="s5c-k"><Face name={name} size={24} />{name}</span>
  return (
    <div className="s5c">
      <Card className="s5c-z" light="zincir"><ol>{CHAIN.map(({ person: p, duty }, i) => { const ok = i < step, now = i === step; return <li key={p.name} data-at={ok ? "in" : now ? "on" : undefined} aria-current={now ? "step" : undefined}><span className="s5c-yuz"><Face name={p.name} size={52} tip={false} />{ok && <i><Icon of={Tick02Icon} size={12} weight={3} /></i>}</span><b>{p.name}</b><span>{duty}</span>{ok ? <em data-y="">{s.round.log[i] ? day(s.round.log[i].at) : "onayladı"}</em> : now ? <em>{i ? "şu an onda" : "şu an sende"}</em> : <em data-b="">bekliyor</em>}</li> })}</ol></Card>
      <Card className="s5c-d" name="Ne değişti?" side={<Segmented size="sm" label="Değişiklik türü" value={tab} onChange={setTab} options={[{ id: "elle", label: `Elle ${edits.length}` }, { id: "kampanya", label: `Kampanya ${camps.length}` }, { id: "zam", label: `Zam ${hikes.length}` }]} />}>
        {tab === "elle" ? <Table key="elle" label="Elle değişiklikler" rows={edits} id={(c) => `${c.i}|${c.q}`} sortBy={["month", 1]} empty="Elle değişiklik yok" onPick={(c) => { setLook("kart", { ay: ledger[c.i].key }) }} columns={[{ key: "month", title: "Nerede", width: "26%", get: (c) => c.i, render: (c) => <span className="fv-uad"><Pic family={c.family} s={32} /><span><b>{c.family}</b><small>{monLong(c.i)}</small></span></span> }, { key: "sistem", title: "Sistem", right: true, width: "14%", render: (c) => <span className="ty-3">{f(c.sistem)}</span> }, { key: "value", title: "Plan", right: true, width: "14%", render: (c) => <b>{f(c.value)}</b> }, { key: "rate", title: "Fark", right: true, width: "12%", get: (c) => c.value / c.sistem, render: (c) => <Up v={c.value / c.sistem - 1} /> }, { key: "why", title: "Sebep", width: "16%", get: (c) => c.edit.why, render: (c) => <span className="s5c-s">{c.edit.why}</span> }, { key: "by", title: "Kim", width: "18%", get: (c) => c.edit.by, render: (c) => face(c.edit.by) }]} />
          : <Table key={tab} label={tab === "zam" ? "Zamlar" : "Kampanyalar"} rows={tab === "zam" ? hikes : camps} id={(e) => e.id} sortBy={["date", 1]} empty={tab === "zam" ? "Zam yok" : "Kampanya yok"} columns={[{ key: "name", title: "Ad", width: "26%", render: (e) => <b>{e.name}</b> }, { key: "scope", title: "Kapsam", width: "26%", get: scope }, { key: "date", title: "Başlangıç", width: "14%", get: (e) => +new Date(e.date), render: (e) => day(e.date) }, { key: "pct", title: tab === "zam" ? "Zam" : "İndirim", right: true, width: "12%", render: (e) => pct(e.pct, 1) }, { key: "fx", title: "Satışa etkisi", right: true, width: "22%", get: (e) => w.effect(e.id)?.lira ?? 0, render: (e) => { const x = w.effect(e.id); return x ? <b>{plus(lira)(x.lira)}</b> : "" } }]} />}
        <div className="s5c-yl"><header><b>Planın yılı</b><Key items={[["Plan", "", "var(--fv-cast)"], KEY.goal]} /></header><Line months={months} past={false} floor={floor} days={false} f={f} at={at} onAt={setAt} label="Aylara göre plan ve hedef" card={(i) => <><h4>{monLong(i)}</h4><p className="ty-s">{f(months[i].value)}, hedef {f(months[i].target)}</p></>} /></div>
      </Card>
      <Card className="s5c-h" name={done ? "Onaylandı" : step ? "Onay sürerken" : "Göndermeden önce"}>
        <div className="s5c-o"><div><label>Plan</label><b>{f(total.mid)}</b></div><div><label>Hedef</label><b>{f(total.target)}</b></div><div><label>{total.gap < 0 ? "Açık" : "Fazla"}</label><b className={total.gap < 0 ? "s5-eksi" : "s5-arti"}>{plus(f)(total.gap)}</b></div></div>
        <ul>{checks.map(([ok, text, label, run]) => <li key={text} data-t={ok ? "+" : "!"}><i><Icon of={ok ? Tick02Icon : Alert02Icon} size={15} /></i><span>{text}</span>{!ok && label && <Button size="sm" onClick={run}>{label}</Button>}</li>)}</ul>
        {worst.length > 0 && <><h4>En büyük açıklar</h4><ul className="s5c-a">{worst.map((m) => <li key={m.key}><button type="button" onClick={() => setLook("kart", { ay: m.key })}><span>{monLong(m.i)}</span><i><u style={{ width: `${(m.gap / worst[0].gap) * 100}%` }} /></i><b>{f(m.gap)}</b></button></li>)}</ul></>}
      </Card>
    </div>
  )
}
