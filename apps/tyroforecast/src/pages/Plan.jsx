// Plan: Defter (tablo gibi doldurulur), On iki kart (ay ay) ve Onay masası (kimde, ne değişti, göndermeden önce ne var, gönder).
import { useMemo, useRef, useState } from "react"
import Alert02Icon from "@hugeicons/core-free-icons/Alert02Icon"
import ArrowTurnBackwardIcon from "@hugeicons/core-free-icons/ArrowTurnBackwardIcon"
import CheckmarkBadge01Icon from "@hugeicons/core-free-icons/CheckmarkBadge01Icon"
import FileExportIcon from "@hugeicons/core-free-icons/FileExportIcon"
import GridViewIcon from "@hugeicons/core-free-icons/GridViewIcon"
import PencilEdit02Icon from "@hugeicons/core-free-icons/PencilEdit02Icon"
import SquareLock02Icon from "@hugeicons/core-free-icons/SquareLock02Icon"
import SquareUnlock02Icon from "@hugeicons/core-free-icons/SquareUnlock02Icon"
import Table01Icon from "@hugeicons/core-free-icons/Table01Icon"
import Tick02Icon from "@hugeicons/core-free-icons/Tick02Icon"
import { Button, Face, Icon, Segmented, Select, day, pct, slug, toast, useRoute } from "@tyro/ui"
import { More } from "@tyro/ui/work.jsx"
import { Pic } from "../look/Pic.jsx"
import { Bar, Big, Card, Goal, Hint, KEY, Key, Line, None, Page, Section, State, Table, Up, monAt, monLong, plus, useLook, useSift, useUnit } from "../look/parts.jsx"
import { QTY } from "../sets/index.js"
import { exportPlan } from "../state/commands.js"
import { CHAIN, FAMILIES, ITEMS, MONTHS, PRODUCTS, WHY, approveNext, clearCell, editCell, editCells, fillMonth, fixesOf, followCalendar, planWorld, recallPlan, refocus, shortFamily, store, toggleLock, tryCells, usePlan } from "../state/index.js"
import { useHints } from "../state/insights.jsx"
import { EditPop, cellText } from "./Plan.Edit.jsx"
import "./Plan.css"

const LOOKS = [{ id: "defter", label: "Defter", icon: Table01Icon }, { id: "kart", label: "On iki kart", icon: GridViewIcon }, { id: "onay", label: "Onay masası", icon: CheckmarkBadge01Icon }]
const SHOW = [{ id: "acik", label: "Hedefin altında" }, { id: "elle", label: "Elle değişenler" }]
const low = (x, t = 0.03) => x.value - x.target < -x.target * t, first = (p) => p.name.split(" ")[0]

export default function Plan() {
  const w = usePlan(), s = store.use(), sift = useSift(), { unit, f } = useUnit(), [look, setLook] = useLook("plan", LOOKS), { query, go } = useRoute("ufuk"), show = SHOW.some((o) => o.id === query.goster) ? query.goster : null, put = (patch) => go("plan", { ...query, ...patch }, { replace: true }), hints = useHints("plan")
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
    <Page flow name="Plan" sub={MONTHS[0].date.getFullYear()} looks={LOOKS} look={look} onLook={setLook}
      acts={<>{look === "onay" && step > 0 && !done && <Button icon={ArrowTurnBackwardIcon} onClick={() => toast("Plan geri çekildi", { undo: recallPlan() })}>Geri çek</Button>}<Button icon={FileExportIcon} onClick={exportPlan}>Dışa aktar</Button>{done ? <span className="fv-tamam"><Icon of={Tick02Icon} size={14} />Onaylandı</span> : look !== "onay" && <Button kind="ink" onClick={() => setLook("onay")}>{step ? "Onay durumu" : "Onaya gönder"}</Button>}</>}
      bar={<Bar sift={{ ...sift, clear: () => go("plan", { gorunum: query.gorunum }, { replace: true }), dirty: sift.dirty || !!show }} show={["aile"]} placeholder="Aile ya da ürün ara" months={false} extra={look !== "onay" && <Select label="Göster" all="Hepsi" options={SHOW} value={show} onChange={(v) => put({ goster: v ?? undefined })} />} />}
      hint={<Hint of={hints.filter((h) => look !== "onay" || h.id !== "kurban")} />}>
      <View {...{ w, s, unit, f, ledger, base, total, kin, act, edit, show, query, put, setLook, sift, step, done, sign, go }} />
      {edit && <EditPop key={`${edit.i}|${edit.q}`} el={edit.el} title={`${monLong(edit.i)}, ${shortFamily(edit.family)}`} unit={unit} cell={cell} value={edit.value ?? cell.value} typed={edit.typed} why={edit.why} onValue={(value) => setEdit((e) => e && { ...e, value })} onApply={apply} onCancel={() => { const e = edit; setEdit(null); home(e.i, e.q) }} onReset={() => act.clear(edit.i, edit.q)} />}
    </Page>
  )
}

// ── Defter ──
const KEYS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }
function Book({ s, unit, f, ledger, total, kin, act, edit, sift, put, go }) {
  const L = ledger.map((m) => s.locks[m.key]), [at, setAt] = useState([Math.max(0, L.findIndex((x) => !x)), kin[0]?.q ?? 0]), box = useRef(null), up = Math.max(0, ...ledger.map((m) => m.gap)), down = Math.max(0, ...ledger.map((m) => -m.gap)), span = up + down || 1, text = (v) => cellText(unit, v), sign = (v) => `${v > 0 ? "+" : "−"}${text(Math.abs(v))}`
  const keys = (e) => { const c = e.target.dataset?.c; if (!c) return; const [i, q] = c.split("|").map(Number), d = KEYS[e.key]; if (d) { e.preventDefault(); const r = kin.findIndex((x) => x.q === q), n = [Math.min(11, Math.max(0, i + d[0])), kin[Math.min(kin.length - 1, Math.max(0, r + d[1]))].q]; setAt(n); box.current.querySelector(`[data-c="${n.join("|")}"]`)?.focus() } else if (/^\d$/.test(e.key) && !e.metaKey && !e.ctrlKey) { e.preventDefault(); act.open(i, q, e.target, e.key) } else if ((e.key === "Backspace" || e.key === "Delete") && ledger[i].cells[q].edit && !L[i]) { e.preventDefault(); act.clear(i, q) } }
  const inside = kin.some((x) => x.q === at[1]) ? at : [at[0], kin[0]?.q]
  if (!kin.length) return <Card><None onClear={() => { sift.clear(); put({ goster: undefined, ara: undefined, aile: undefined }) }} /></Card>
  return (
    <Card className="s5a" light="defter" name="Aylık plan" side={<><span className="s5a-nasil"><i>{text(ledger[inside[0]].cells[inside[1]].value)}</i>Hücreye bas, yaz</span><Key items={[["Hedefin altında", "kutu", "var(--fv-neg-wash)"], ["Elle değişti", "nokta", "var(--fv-cast)"], ["Kilitli", "kutu", "var(--fv-track)"]]} /></>}>
      <div className="s5a-kay" ref={box} onKeyDown={keys}><table>
        <colgroup><col style={{ width: "11.5rem" }} />{ledger.map((m) => <col key={m.key} />)}<col style={{ width: "4.75rem" }} /><col style={{ width: "4.75rem" }} /></colgroup>
        <thead><tr><th scope="col">{unit === "ton" ? QTY.name : "milyon ₺"}</th>{ledger.map((m, i) => <th key={m.key} scope="col" data-k={L[i] || undefined}><button type="button" aria-pressed={!!L[i]} aria-label={`${monLong(i)}: ${L[i] ? "kilidi aç" : "kilitle"}`} data-tip={L[i] ? "Kilidi aç" : "Ayı kilitle"} onClick={() => act.lock(i)}>{monAt(i)}<Icon of={L[i] ? SquareLock02Icon : SquareUnlock02Icon} size={12} /></button></th>)}<th scope="col">Yıl</th><th scope="col">Hedefe</th></tr></thead>
        <tbody>{kin.map(({ family, q }) => { const row = ledger.map((m) => m.cells[q]), v = row.reduce((a, x) => a + x.value, 0), t = row.reduce((a, x) => a + x.target, 0); return <tr key={family}><th scope="row"><button type="button" className="s5a-ad" data-tip="Ürünlerini gör" onClick={() => go("urunler", { aile: slug(family), gorunum: "liste" })}><Pic family={family} s={30} /><span>{family}</span></button></th>
          {row.map((x, i) => <td key={i} data-k={L[i] || undefined} data-a={low(x, 0.05) && !L[i] ? "" : undefined} data-e={x.edit ? "" : undefined} data-at={(!edit && inside[0] === i && inside[1] === q) || undefined} data-sec={edit?.i === i && edit?.q === q ? "" : undefined}><button type="button" data-c={`${i}|${q}`} data-light={`ay-${ledger[i].key}-${q}`} tabIndex={inside[0] === i && inside[1] === q ? 0 : -1} aria-label={`${monLong(i)}, ${family}: ${f(x.value)}, hedef ${f(x.target)}${x.edit ? `, ${x.edit.by}: ${x.edit.why}` : ""}`} data-tip={x.edit ? `${x.edit.why} · ${x.edit.by}` : `hedef ${f(x.target)}`} onFocus={() => setAt([i, q])} onClick={(e) => act.open(i, q, e.currentTarget)}>{text(x.value)}</button></td>)}
          <td><b>{text(v)}</b></td><td className={v < t ? "s5-eksi" : "s5-arti"}>{sign(v - t)}</td></tr> })}</tbody>
        <tfoot>
          <tr><th scope="row">Toplam</th>{ledger.map((m, i) => <td key={m.key} data-k={L[i] || undefined}>{text(m.value)}</td>)}<td data-light="rakam">{text(total.mid)}</td><td className={total.gap < 0 ? "s5-eksi" : "s5-arti"}>{sign(total.gap)}</td></tr>
          <tr className="s5a-h"><th scope="row">Hedef</th>{ledger.map((m, i) => <td key={m.key} data-k={L[i] || undefined}>{text(m.target)}</td>)}<td>{text(total.target)}</td><td /></tr>
          <tr className="s5a-c" style={{ "--sifir": `${(up / span) * 100}%` }}><th scope="row">Hedefe göre</th>{ledger.map((m, i) => { const n = m.gap < 0, can = n && !L[i] && -m.gap > m.target * 0.002, body = <span style={{ "--boy": `${(Math.abs(m.gap) / span) * 100}%` }} data-t={n ? "-" : "+"}><i /><b>{sign(m.gap)}</b></span>; return <td key={m.key} data-k={L[i] || undefined}>{can ? <button type="button" data-tip="Açığı kapat" aria-label={`${monLong(i)}: ${f(-m.gap)} eksik, açığı kapat`} onClick={() => act.fill(i)}>{body}</button> : body}</td> })}<td /><td /></tr>
        </tfoot>
      </table></div>
    </Card>
  )
}

// ── On iki kart: karta bas, yanındaki panel o ayın nerede kaldığını göstersin ──
function Cards({ s, f, ledger, kin, act, query, put, show }) {
  const [full, setFull] = useState(false), L = (m) => s.locks[m.key], fits = (m) => !show || (show === "elle" ? m.cells.some((c) => c.edit) : low(m) && !L(m)), auto = ledger.findIndex((m) => !L(m) && low(m)), asked = ledger.findIndex((m) => m.key === query.ay), i = asked >= 0 ? asked : Math.max(0, auto), m = ledger[i], lock = L(m)
  const part = (x) => (kin.length === FAMILIES.length ? x : kin.reduce((a, { q }) => ({ value: a.value + x.cells[q].value, target: a.target + x.cells[q].target }), { value: 0, target: 0 })), list = ledger.map((x, k) => ({ x, k, t: part(x) })).filter(({ x }) => fits(x)), cells = kin.map(({ q }) => ({ ...m.cells[q], q })).sort((a, b) => a.gap - b.gap), now = part(m), gap = now.value - now.target
  return (
    <div className="s5b">
      {list.length ? <div className="s5b-i" data-light="ay">{list.map(({ x, k, t }) => { const d = t.value - t.target, n = x.cells.filter((c) => c.edit).length, [tone, word] = L(x) ? ["bos", "Kilitli"] : low(t) ? ["kotu", plus(f)(d)] : d < -t.target * 0.01 ? ["uyari", plus(f)(d)] : ["iyi", "Hedefte"]; return (
        <button key={x.key} type="button" aria-pressed={k === i} data-k={L(x) || undefined} data-light={`ay-${x.key}`} data-tip={`hedef ${f(t.target)}`} onClick={() => put({ ay: x.key })}>
          <header><b>{monLong(k)}</b>{n > 0 && <i data-tip={`${n} elle değişiklik`}><Icon of={PencilEdit02Icon} size={14} /></i>}</header>
          <strong>{f(t.value)}</strong><Goal v={t.value} h={t.target} full={1.12} bad={tone === "kotu"} /><State t={tone}>{word}</State></button>) })}</div> : <Card><None onClear={() => put({ goster: undefined })}>{show === "elle" ? "Elle değişen ay yok" : "Hedefin altında ay yok"}</None></Card>}
      <Card className="s5b-y" name={`${monLong(i)} ${m.date.getFullYear()}`} side={<Button size="sm" icon={lock ? SquareLock02Icon : SquareUnlock02Icon} onClick={() => act.lock(i)}>{lock ? "Kilidi aç" : "Kilitle"}</Button>}>
        <div className="s5b-t"><Big>{f(now.value)}</Big><p>hedef {f(now.target)}<State t={gap < 0 ? "kotu" : "iyi"}>{plus(f)(gap)}</State></p></div>
        <ul>{(full ? cells : cells.slice(0, 5)).map((c) => <li key={c.family}><button type="button" data-c={`${i}|${c.q}`} data-tip={c.edit ? `${c.edit.why} · ${c.edit.by}` : "Rakamı düzelt"} aria-label={`${c.family}: ${f(c.value)}, hedef ${f(c.target)}, düzenle`} onClick={(e) => act.open(i, c.q, e.currentTarget)}><Pic family={c.family} s={32} /><span>{c.family}{c.edit && <i />}</span><em><b>{f(c.value)}</b><small data-t={c.gap < 0 ? "-" : "+"}>{plus(f)(c.gap)}</small></em></button></li>)}</ul>
        {cells.length > 5 && <div className="fv-foot"><span>{cells.length} aile</span><More onClick={() => setFull(!full)}>{full ? "Daha az" : "Hepsi"}</More></div>}
        {!lock && m.gap < -m.target * 0.002 && <div className="s5b-k"><Button kind="light" onClick={() => act.fill(i)}>{f(-m.gap)} açığı kapat</Button></div>}
      </Card>
    </div>
  )
}

// ── Onay masası: kimde, ne değişti, göndermeden önce ne var; sağda gönder ──
function Desk({ w, s, f, unit, ledger, total, kin, step, done, sign, setLook, go }) {
  const [tab, setTab] = useState("elle"), hit = (x) => kin.some((k) => k.family === x), edits = ledger.flatMap((m, i) => m.cells.map((c, q) => ({ ...c, i, q })).filter((c) => c.edit && hit(c.family))), events = (kind) => s.events.filter((e) => e.kind === kind && (kin.length === FAMILIES.length || hit(e.family ?? ITEMS.find((p) => p.code === e.code)?.family))), camps = events("kampanya"), hikes = events("zam"), fixes = fixesOf(w).length
  const short = ledger.filter((m) => low(m) && !s.locks[m.key]), open = ledger.filter((m) => !s.locks[m.key]).length, floor = Math.min(...ledger.flatMap((m) => [m.value, m.target])) * 0.8, months = w.months({}, unit), lira = f.lira
  const checks = [
    [!short.length, short.length ? `${short.length} ay hedefin %3 altında` : "Bütün aylar hedefe yakın", "Bak", () => setLook("kart", { goster: "acik" })],
    [s.byCalendar, s.byCalendar ? "Hedef bu yılın bayramlarında" : "Hedef geçen yılın bayramlarında", "Uydur", () => toast("Hedef takvime uydu", { undo: followCalendar() })],
    [!fixes, fixes ? `${fixes} ürünün tahmini düzeltilebilir` : "Bütün tahminler düzeltildi", "Bak", () => go("isabet")],
    [true, open ? `${open} ay son onayda kilitlenir` : "Bütün aylar kilitli"],
  ], warn = checks.filter(([ok]) => !ok).length
  const scope = (e) => [e.code ? ITEMS.find((p) => p.code === e.code)?.name : e.family ?? "Bütün ürünler", e.region].filter(Boolean).join(", "), cut = (q) => ({ ...q, sort: false })
  return (
    <>
      <Card className="s5c-z" light="zincir"><ol>{CHAIN.map(({ person: p, duty }, i) => { const ok = i < step, now = i === step; return <li key={p.name} data-at={ok ? "in" : now ? "on" : undefined} aria-current={now ? "step" : undefined}><span className="s5c-yuz"><Face name={p.name} size={56} tip={false} />{ok && <i><Icon of={Tick02Icon} size={12} weight={3} /></i>}</span><b>{p.name}</b><span>{duty}</span>{ok ? <em data-y="">{s.round.log[i] ? day(s.round.log[i].at) : "onayladı"}</em> : now && <em>{i ? "şu an onda" : "şu an sende"}</em>}</li> })}</ol></Card>
      <div className="s5c">
        <div>
          <Section name="Ne değişti?" side={<Segmented size="sm" label="Değişiklik türü" value={tab} onChange={setTab} options={[{ id: "elle", label: `Elle ${edits.length}` }, { id: "kampanya", label: `Kampanya ${camps.length}` }, { id: "zam", label: `Zam ${hikes.length}` }]} />}><Card>
            {tab === "elle" ? <Table key="elle" label="Elle değişiklikler" rows={edits} id={(c) => `${c.i}|${c.q}`} empty="Elle değişiklik yok" onPick={(c) => setLook("kart", { ay: ledger[c.i].key })} columns={[{ key: "month", title: "Nerede", width: "31%", tel: "44%", render: (c) => <span className="fv-uad"><Pic family={c.family} s={34} /><span><b>{c.family}</b><small>{monLong(c.i)}</small></span></span> }, { key: "sistem", title: "Sistem", right: true, width: "16%", render: (c) => <span className="ty-3">{f(c.sistem)}</span> }, { key: "value", title: "Plan", right: true, width: "16%", tel: "28%", render: (c) => <b>{f(c.value)}</b> }, { key: "rate", title: "Fark", right: true, width: "13%", tel: "28%", render: (c) => <Up v={c.value / c.sistem - 1} /> }, { key: "why", title: "Sebep", width: "24%", render: (c) => <span className="s5c-s"><Face name={c.edit.by} size={24} />{c.edit.why}</span> }].map(cut)} />
              : <Table key={tab} label={tab === "zam" ? "Zamlar" : "Kampanyalar"} rows={tab === "zam" ? hikes : camps} id={(e) => e.id} empty={tab === "zam" ? "Zam yok" : "Kampanya yok"} onPick={() => go("mevsim", { gorunum: "takvim" })} columns={[{ key: "name", title: "Ad", width: "27%", tel: "62%", render: (e) => <b>{e.name}</b> }, { key: "scope", title: "Kapsam", width: "27%", get: scope }, { key: "date", title: "Başlangıç", width: "15%", render: (e) => day(e.date) }, { key: "pct", title: tab === "zam" ? "Zam" : "İndirim", right: true, width: "12%", render: (e) => pct(e.pct, 1) }, { key: "fx", title: "Satışa etkisi", right: true, width: "19%", tel: "38%", render: (e) => { const x = w.effect(e.id); return x ? <b>{plus(lira)(x.lira)}</b> : "" } }].map(cut)} />}</Card></Section>
          <Section name={step && !done ? "Onaydan önce" : "Göndermeden önce"} note={warn ? `${warn} konu açık` : "her şey hazır"}><Card><ul className="s5c-h">{checks.map(([ok, text, label, run]) => <li key={text} data-t={ok ? "+" : "!"}><i><Icon of={ok ? Tick02Icon : Alert02Icon} size={16} /></i><span>{text}</span>{!ok && label && <Button size="sm" onClick={run}>{label}</Button>}</li>)}</ul></Card></Section>
        </div>
        <Card className="s5c-g" name={done ? "Onaylandı" : step ? `${first(CHAIN[step].person)} onaylıyor` : "Gönder"}>
          <div className="s5b-t"><Big>{f(total.mid)}</Big><p>hedef {f(total.target)}<State t={total.gap < 0 ? "kotu" : "iyi"}>{plus(f)(total.gap)}</State></p></div>
          <Line months={months} past={false} floor={floor} days={false} f={f} label="Aylara göre plan ve hedef" />
          <div className="s5c-k"><Key items={[["Plan", "", "var(--fv-cast)"], KEY.goal]} /></div>
          <div className="s5b-k">{done ? <Button onClick={() => toast("Plan geri çekildi", { undo: recallPlan() })}>Geri çek</Button> : <Button kind="ink" onClick={sign}>{step ? `${first(CHAIN[step].person)} olarak onayla` : "Onaya gönder"}</Button>}</div>
        </Card>
      </div>
    </>
  )
}
