// Görevler: liste, pano ve takvim. Aynı görevler, üç çalışma biçimi; her değişiklik geri alınır.
import { useMemo, useRef, useState } from "react"
import Add01Icon from "@hugeicons/core-free-icons/Add01Icon"
import ArrowLeft01Icon from "@hugeicons/core-free-icons/ArrowLeft01Icon"
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon"
import { Button, Face, Field, Input, Menu, Pop, Select, groupBy, iso, num, parseIso, usePhone, useRoute } from "@tyro/ui"
import { MEMBER, PHASES, PORTFOLIO, TEAM, TODAY, TODAY_D, actions, dOf, dateAt, openStone, openTask, usePlan, HOME, when, yarn } from "@/state/index.js"
import { Bar, Card, Dot, Export, Lanes, None, PERSON_PICK, PHASE_PICK, PROJECT_PICK, Page, PickBar, Pills, STEPS, StepTag, Table, Who, finder, pickColumn, useLook, usePicks } from "@/look/parts.jsx"
import { useSift } from "@/state/route.js"
import { Day } from "./Overview.jsx"
import "./pages.css"

const LOOKS = [{ id: "liste", label: "Liste" }, { id: "pano", label: "Pano" }, { id: "takvim", label: "Takvim" }]
const KIND = [{ id: "acik", label: "Açık", tone: "var(--fv-cast)", ok: (t) => !t.done }, { id: "gecikti", label: "Gecikti", tone: "var(--fv-neg)", ok: (t) => t.late }, { id: "hafta", label: "İki hafta içinde", tone: "var(--fv-warn)", ok: (t) => !t.done && t.d >= TODAY_D && t.d <= TODAY_D + 14 }, ...STEPS.map((s) => ({ ...s, ok: (t) => t.step === s.id }))]
const PEOPLE = PERSON_PICK.options

export function Tasks() {
  const D = usePlan(), sift = useSift(), [look, setLook] = useLook("gorevler", LOOKS)
  const all = useMemo(() => { const ok = finder(sift.q); return D.tasks().filter((t) => (!sift.proje || t.pr === sift.proje) && (!sift.kisi || t.p === sift.kisi) && (!sift.asama || t.k === +sift.asama) && ok(t.name, t.prName, t.who)) }, [D, sift.q, sift.proje, sift.kisi, sift.asama])
  const kind = KIND.find((k) => k.id === (sift.durum ?? (look === "liste" ? "acik" : null))), rows = useMemo(() => (kind ? all.filter(kind.ok) : all), [all, kind]), shown = look === "pano" ? ["acik", "gecikti", "hafta"] : look === "takvim" ? ["acik", "gecikti", "bitti"] : ["acik", "gecikti", "hafta", "kontrol", "bitti"]
  return (
    <Page name="Görevler" sub={`${num(D.tasks().filter((t) => !t.done).length)} açık, ${num(D.tasks().filter((t) => t.done).length)} bitti`} className={`pj-gorevler is-${look}`} looks={LOOKS} look={look} onLook={setLook}
      acts={<><Export file="Görevler" rows={rows} columns={[{ title: "Görev", key: "name", width: 30 }, { title: "Proje", key: "prName", width: 24 }, { title: "Kişi", key: "who", width: 20 }, { title: "Aşama", value: (t) => PHASES[t.k] }, { title: "Son gün", value: (t) => dateAt(t.d), format: "dd.mm.yyyy" }, { title: "Adım", value: (t) => STEPS.find((s) => s.id === t.step).label }]} /><AddTask pr={sift.proje} p={sift.kisi} /></>}
      bar={<Bar sift={sift} find="Görev, proje, kişi ara" picks={[PROJECT_PICK, PERSON_PICK, PHASE_PICK]}><Pills label="Durum" value={kind?.id} onPick={(v) => sift.set({ durum: v ?? (look === "liste" ? "hepsi" : null) })} items={KIND.filter((k) => shown.includes(k.id)).map((k) => ({ ...k, n: all.filter(k.ok).length }))} /></Bar>}>
      {look === "takvim" ? <Month rows={rows} D={D} /> : rows.length ? look === "pano" ? <Board rows={rows} /> : <List rows={rows} /> : <Card><None onClear={sift.clear} /></Card>}
    </Page>
  )
}
/** Yeni görev: ad, proje, kişi, gün */
export function AddTask({ pr, p, day = TODAY_D + 7, kind = "ink", size }) {
  const ref = useRef(null), [open, set] = useState(false), [f, put] = useState({ name: "", pr, p, d: day }), proj = f.pr && PORTFOLIO.find((x) => x.id === f.pr), ok = f.name.trim() && f.pr
  const start = () => { put({ name: "", pr: pr ?? null, p: p ?? null, d: day }); set((v) => !v) }, save = (e) => { e.preventDefault(); if (!ok) return; actions.addTask({ name: f.name.trim(), pr: f.pr, p: f.p ?? proj.lead, d: f.d }); set(false) }
  return <><span ref={ref} style={{ display: "inline-flex" }}><Button kind={kind} size={size} icon={Add01Icon} aria-haspopup="dialog" aria-expanded={open} onClick={start}>Görev ekle</Button></span>
    <Pop anchor={ref} open={open} onClose={() => set(false)} align="end" pad width={320} label="Görev ekle"><form className="pj-form" onSubmit={save}>
      <Field label="Görev"><Input value={f.name} autoFocus placeholder="Ne yapılacak?" onChange={(name) => put({ ...f, name })} /></Field>
      <Field label="Proje"><Select label="Proje" kind="soft" options={PROJECT_PICK.options} value={f.pr} onChange={(v) => put({ ...f, pr: v })} /></Field>
      <Field label="Kişi"><Select label="Kişi" kind="soft" options={PEOPLE} value={f.p ?? proj?.lead ?? null} onChange={(v) => put({ ...f, p: v })} /></Field>
      <Field label="Son gün"><Input type="date" value={iso(dateAt(f.d))} min={iso(TODAY)} onChange={(v) => v && put({ ...f, d: dOf(parseIso(v)) })} /></Field>
      <Button kind="ink" type="submit" disabled={!ok}>Ekle</Button>
    </form></Pop></>
}
const stepMenu = (ids) => STEPS.map((s) => ({ id: s.id, label: s.label, run: () => actions.editTasks(ids, { step: s.id }) }))
const giveMenu = (ids) => TEAM.map((t) => ({ id: t.id, label: t.name, run: () => actions.editTasks(ids, { p: t.id }) }))
/** Adım etiketi; basınca değişir */
export const StepPick = ({ t }) => <Menu label="Adım" items={stepMenu([t.id]).map((x) => ({ ...x, on: x.id === t.step }))}><button type="button" className="pj-adim" onClick={(e) => e.stopPropagation()}><StepTag t={t} /></button></Menu>

export function List({ rows, project = true }) {
  const phone = usePhone(), [live, picks] = usePicks(rows), ids = live.map((t) => t.id), run = (patch) => { actions.editTasks(ids, patch); picks.clear() }
  return <Card light="liste"><Table min={phone ? 1 : project ? 56 : 44} rows={rows} label="Görevler" sortBy={["gun", 1]} onPick={(t) => openTask(t.id)} picked={useRoute(HOME).query.gorev} columns={[
    pickColumn(picks),
    { key: "ad", title: "Görev", get: (t) => t.name, render: (t) => phone && project ? <span className="pj-iki"><b data-bitti={t.done || undefined}>{t.name}</b><small>{t.prName}</small></span> : <b data-bitti={t.done || undefined}>{t.name}</b> },
    ...(project ? [{ key: "proje", title: "Proje", width: "21%", get: (t) => t.prName, render: (t) => <Dot pr={t.pr} link={false} /> }] : []),
    { key: "kisi", title: "Kişi", width: "19%", get: (t) => t.who, render: (t) => <Who id={t.p} s={26} sub={false} link={false} /> },
    { key: "asama", title: "Aşama", width: "11%", get: (t) => t.k, render: (t) => PHASES[t.k] },
    { key: "gun", title: "Son gün", width: "10%", get: (t) => t.d, render: (t) => <span data-t={t.late ? "kotu" : undefined} className="pj-tarih">{when(t.d)}{t.late && <small data-t="kotu">{TODAY_D - t.d} gün geçti</small>}</span> },
    { key: "adim", title: "Adım", width: "12%", get: (t) => STEPS.findIndex((s) => s.id === t.step), render: (t) => <StepPick t={t} /> },
  ].filter((c) => !phone || !["proje", "kisi", "asama"].includes(c.key)).map((c) => (phone && c.key === "gun" ? { ...c, width: "22%" } : phone && c.key === "adim" ? { ...c, width: "31%" } : c))} /><PickBar n={live.length} onClear={picks.clear}><Menu side="top" label="Adım" items={stepMenu(ids)}><button type="button">Adım</button></Menu><Menu side="top" label="Kişi" items={giveMenu(ids)}><button type="button">Devret</button></Menu><button type="button" onClick={() => run({ by: 7 })}>1 hafta ertele</button><button type="button" data-ana="" onClick={() => run({ step: "bitti" })}>Bitir</button></PickBar></Card>
}
const Board = ({ rows }) => <Lanes label="Görev panosu" step={5} onDrop={(t, l) => actions.editTasks([t.id], { step: l.id })} lanes={STEPS.map((s) => { const items = rows.filter((t) => t.step === s.id), late = items.filter((t) => t.late).length; return { id: s.id, name: s.label, tone: s.tone, items: s.id === "bitti" ? [...items].reverse() : items, note: late ? <span data-t="kotu">{late} gecikti</span> : null } })} card={(t) => (
  <div className="pj-gorevkart">
    <button type="button" className="pj-gorevkart-ad" data-bitti={t.done || undefined} onClick={() => openTask(t.id)}>{t.name}</button>
    <Dot pr={t.pr} link={false} />
    {!t.done && <span className="fw-satir"><span className="pj-tarih" data-t={t.late ? "kotu" : undefined}>{when(t.d)}</span><Menu label="Kişi" items={giveMenu([t.id]).map((x) => ({ ...x, on: x.id === t.p }))}><button type="button" aria-label={`${t.who}, devret`}><Face name={t.who} photo={MEMBER.get(t.p)?.photo} size={26} /></button></Menu></span>}
  </div>)} />

function Month({ rows, D }) {
  const phone = usePhone(), [by, setBy] = useState(0), [over, setOver] = useState(null), [full, setFull] = useState(null), held = useRef(null), first = new Date(TODAY.getFullYear(), TODAY.getMonth() + by, 1), lead = (first.getDay() + 6) % 7, n = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate(), d0 = dOf(first) - lead, weeks = Math.ceil((lead + n) / 7), map = useMemo(() => groupBy(rows, (t) => t.d), [rows]), ids = new Set(rows.map((t) => t.pr)), stones = groupBy(D.stones().filter((t) => ids.has(t.pr)), (t) => t.d)
  return <Card light="takvim" name={first.toLocaleDateString("tr", { month: "long", year: "numeric" })} side={<><Button size="sm" kind="ghost" icon={ArrowLeft01Icon} tip="Önceki ay" onClick={() => setBy((v) => v - 1)} /><Button size="sm" onClick={() => setBy(0)}>Bu ay</Button><Button size="sm" kind="ghost" icon={ArrowRight01Icon} tip="Sonraki ay" onClick={() => setBy((v) => v + 1)} /></>}>
    {phone ? <ul className="pj-ajanda">{Array.from({ length: n }, (_, i) => d0 + lead + i).filter((d) => map[d] || stones[d]).map((d) => <li key={d} data-bugun={d === TODAY_D || undefined}><Day d={d} /><div>
      {(stones[d] ?? []).map((t) => <button key={t.id} type="button" onClick={() => openStone(t.id)}><i className="pj-tas" /><span className="pj-iki"><b>{t.name}</b><small>{D.project(t.pr).name}, kilometre taşı</small></span></button>)}
      {(map[d] ?? []).map((t) => <button key={t.id} type="button" onClick={() => openTask(t.id)}><i className="pj-benek" style={{ "--yarn": yarn(t.pr) }} /><span className="pj-iki"><b data-bitti={t.done || undefined} data-t={t.late ? "kotu" : undefined}>{t.name}</b><small>{t.prName}, {t.who}</small></span></button>)}</div></li>)}</ul> : <div className="pj-ay" style={{ "--hafta": weeks }}>
      {["Pzt", "Sal", "Çar", "Per", "Cum"].map((x) => <em key={x}>{x}</em>)}
      {Array.from({ length: weeks * 7 }, (_, i) => d0 + i).filter((d, i) => i % 7 < 5).map((d) => { const x = dateAt(d), list = map[d] ?? []; return <section key={d} data-dis={x.getMonth() !== first.getMonth() || undefined} data-bugun={d === TODAY_D || undefined} data-ust={over === d || undefined} onDragOver={(e) => { e.preventDefault(); setOver(d) }} onDragLeave={() => setOver(null)} onDrop={(e) => { e.preventDefault(); setOver(null); if (held.current && held.current.d !== d) actions.editTasks([held.current.id], { d }) }}>
        <b>{x.getDate()}</b>{(stones[d] ?? []).map((t) => <button key={t.id} type="button" className="pj-ay-tas" onClick={() => openStone(t.id)} data-tip={`${D.project(t.pr).name}: ${t.name}`}><i className="pj-tas" />{t.name}</button>)}
        {list.slice(0, full === d ? 99 : 3).map((t) => <button key={t.id} type="button" draggable onDragStart={(e) => { held.current = t; e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", t.id) }} data-bitti={t.done || undefined} data-t={t.late ? "kotu" : undefined} style={{ "--yarn": yarn(t.pr) }} data-tip={`${t.prName}, ${t.who}`} onClick={() => openTask(t.id)}>{t.name}</button>)}{list.length > 3 && <button type="button" className="pj-ay-daha" aria-expanded={full === d} onClick={() => setFull(full === d ? null : d)}>{full === d ? "Daha az" : `${list.length - 3} görev daha`}</button>}</section> })}
    </div>}
  </Card>
}
