// Genel bakış: işin bütünü tek bakışta. Pano rakamları, Yol haritası zamanı, Bugün yapılacakları gösterir.
import { useMemo, useState } from "react"
import { Face, dayLong, go, money, num, pct, sum, toast, weekday } from "@tyro/ui"
import { Jobs, Kpi } from "@tyro/ui/work.jsx"
import { KINDS, LAST, MEMBER, TEAM, TODAY, TODAY_D, actions, dateAt, jobsNow, openPerson, openProject, openStone, openTask, setQuery, usePlan, when, yarn } from "@/state/index.js"
import { AREA_PICK, Bar, Card, Export, Hint, Key, More, Page, Pills, Section, StoneTag, Swatch, healthOf, hitsOf, useFew, useLook, useProjects } from "@/look/parts.jsx"
import { Gantt } from "@/look/Gantt.jsx"
import { useInsights } from "@/state/insights.jsx"
import { useSift } from "@/state/route.js"
import "./pages.css"

const LOOKS = [{ id: "pano", label: "Pano" }, { id: "yol", label: "Yol haritası" }, { id: "bugun", label: "Bugün" }]
/** İş listesi satırları: simge ve tek dokunuşla çözüm */
export const jobRows = (D) => jobsNow(D).map((j) => ({ ...j, mark: j.p ? <Face name={MEMBER.get(j.p).name} photo={MEMBER.get(j.p).photo} size={34} tip={false} /> : <Swatch id={j.pr} size={34} />, run: j.run ? () => { const undo = j.run(); if (undo) toast(j.done, { undo }) } : j.open }))

export function Overview() {
  const D = usePlan(), sift = useSift(), [look, setLook] = useLook("genel", LOOKS), rows = useProjects(D, sift), View = { pano: Board, yol: Road, bugun: Today }[look], ids = useMemo(() => new Set(rows.map((p) => p.id)), [rows]), tip = useInsights().find((x) => !x.pr || ids.has(x.pr))
  return (
    <Page name="Genel bakış" sub={`${dayLong(TODAY)}, ${weekday(TODAY)}`} className={`pj-genel is-${look}`} looks={LOOKS} look={look} onLook={setLook} flow={look !== "yol"} hint={look === "pano" && tip && <Hint of={tip} />}
      acts={<Export file="Proje özeti" rows={rows} columns={[{ title: "Proje", key: "name", width: 26 }, { title: "Konu", key: "areaName", width: 18 }, { title: "Durum", value: (p) => healthOf(p)[1] }, { title: "İlerleme", value: (p) => p.progress, format: "0%" }, { title: "Planlanan bitiş", value: (p) => dateAt(p.end), format: "dd.mm.yyyy" }, { title: "Olası bitiş", value: (p) => dateAt(p.finish.p80), format: "dd.mm.yyyy" }, { title: "Tavan", value: (p) => p.budget.cap, format: "#,##0" }, { title: "Beklenen", value: (p) => Math.round(p.budget.eac), format: "#,##0" }]} />}
      bar={<Bar sift={sift} find="Proje, kişi, görev ara" hits={hitsOf()} picks={[AREA_PICK]} />}>
      <View {...{ D, rows, ids, tip, konu: sift.konu }} />
    </Page>
  )
}

// ── Pano: dört rakam, sonra üç soru. Projeler nerede, bugün ne yapmalı, ekip ve para yetiyor mu ──
function Board({ D, rows, ids, tip, konu }) {
  const live = rows.filter((p) => p.state !== "bitti"), on = live.filter((p) => p.state === "suruyor"), t = D.totals(), cap = sum(rows, (p) => p.budget.cap), spent = sum(rows, (p) => p.budget.spent), eac = sum(rows, (p) => p.budget.eac), late = live.filter((p) => p.finish.late > 0.5)
  // TYRO'nun önerdiği iş yukarıda duruyor; listede bir daha yazmaz
  const jobs = useMemo(() => jobRows(D), [D]).filter((j) => !j.pr || ids.has(j.pr)), stones = D.stones().filter((x) => !x.done && ids.has(x.pr)), risk = stones.filter((x) => x.risk), worst = [...live].sort((a, b) => b.risk.v - a.risk.v).slice(0, 6), open = D.tasks().filter((x) => !x.done && ids.has(x.pr))
  return <>
    <div className="fw-kpis" data-light="rakam">
      <Kpi name="Zamanında giden proje" v={live.length ? pct(1 - late.length / live.length) : "–"} note={late.length ? `${num(late.length)} proje gecikebilir` : "gecikecek proje yok"} onClick={() => go("projeler", { gorunum: "liste", durum: "riskli", konu })} />
      <Kpi name="Riskli kilometre taşı" v={num(risk.length)} note="45 günde gecikebilir" onClick={() => go("taslar", { gorunum: "liste", durum: "riskli", konu })} />
      <Kpi name="Sıkışan kişi" v={num(t.squeezed)} note={`${num(TEAM.length)} kişilik ekipte`} onClick={() => go("ekip", { gorunum: "kisiler", durum: "sikisan" })} />
      <Kpi name="Harcanan bütçe" v={money(spent)} note={cap ? `tavanın ${pct(spent / cap)} kadarı` : ""} onClick={() => go("butce", { konu })} />
    </div>
    <Section name="Projeler nerede?" note={`${num(on.length)} sürüyor, ${num(live.length - on.length)} sırada`} side={<More onClick={() => go("projeler", { gorunum: "cizelge", konu })}>Hepsi</More>}>
      <Card light="yol" className="pj-pano-yol"><Gantt rows={worst} from={-42} to={182} boy="3.375rem" side="17rem" kilim={24} stones={false} /><footer className="fv-foot"><Key items={[["Biten iş", "kutu", "var(--fv-bar)"], ["Olası gecikme", "kesik", "var(--fv-neg)"]]} /><span>En riskliden başlar</span></footer></Card>
    </Section>
    <Section name="Bugün" side={<More onClick={() => setQuery({ gorunum: "bugun" })}>{num(jobs.length)} işin hepsi</More>}>
      <div className="fv-altin">
        <Card name="Seni bekleyen işler" light="isler"><Jobs list={jobs.filter((j) => j.id !== tip?.id)} n={5} big /></Card>
        <Card name="Yaklaşan görevler" light="gorevler" side={<More onClick={() => go("gorevler", { gorunum: "liste" })}>{num(open.length)} görev</More>}><div className="fw-govde"><Todo list={open.filter((x) => !x.late).slice(0, 6)} /></div></Card>
      </div>
    </Section>
    <Section name="Ekip ve para">
      <div className="fv-izg" style={{ "--n": 3 }}>
        <Card name="Ekip doluluğu" light="doluluk" side={<More onClick={() => go("ekip", { gorunum: "doluluk" })}>Ekip</More>}><Load D={D} n={8} /><footer className="fv-foot"><span>Kırmızı: payını aşan kişi</span></footer></Card>
        <Card name="Sıradaki kilometre taşları" light="taslar" side={<More onClick={() => go("taslar", { gorunum: "takvim" })}>Hepsi</More>}><div className="fw-govde"><ul className="fw-sira" style={{ "--k": "2.75rem minmax(0,1fr) auto" }}>{stones.slice(0, 4).map((x) => <li key={x.id}><button type="button" onClick={() => openStone(x.id)}><Day d={x.d} /><span className="pj-iki"><b>{x.name}</b><small>{D.project(x.pr).name}</small></span><StoneTag t={x} /></button></li>)}</ul></div></Card>
        <Card name="Bütçesi en dolu projeler" light="butce" side={<More onClick={() => go("butce", { konu })}>Bütçe</More>}><div className="fw-govde"><ul className="fw-sira" style={{ "--k": "minmax(0,1fr) auto" }}>{[...live].sort((a, b) => b.budget.ratio - a.budget.ratio).slice(0, 4).map((p) => <li key={p.id}><button type="button" onClick={() => openProject(p.id, "butce")}><span className="pj-para"><span>{p.name}</span><Spend b={p.budget} /></span><em data-t={p.budget.bust ? "kotu" : undefined}>{pct(p.budget.ratio)}</em></button></li>)}</ul></div><footer className="fv-foot"><span>Bitişte beklenen</span><b>{money(eac)}</b></footer></Card>
      </div>
    </Section>
  </>
}
export const Day = ({ d }) => { const x = dateAt(d); return <span className="pj-gun" data-gec={d < TODAY_D || undefined}><b>{x.getDate()}</b><small>{x.toLocaleDateString("tr", { month: "short" })}</small></span> }
/** Harcanan (koyu), beklenen (açık), tavan çentiği */
export const Spend = ({ b }) => { const top = Math.max(b.cap, b.eac) * 1.04; return <span className="pj-harca" data-tip={`Harcanan ${money(b.spent)}, bitişte ${money(b.eac)}, tavan ${money(b.cap)}`}><i style={{ width: `${(b.eac / top) * 100}%` }} data-t={b.bust ? "kotu" : undefined} /><u style={{ width: `${(b.spent / top) * 100}%` }} /><s style={{ left: `${(b.cap / top) * 100}%` }} /></span> }
/** Haftalık doluluk: sütun boyu ekip doluluğu, altındaki sayı payını aşan kişi */
export function Load({ D, n = 12, onPick }) {
  const ws = Array.from({ length: n }, (_, w) => ({ w, v: D.occupancy(w, w), hot: TEAM.filter((t) => D.cell(t.id, w).v > 1.02).length }))
  return <div className="pj-yuk" style={{ "--n": n }}>{ws.map((x) => <button key={x.w} type="button" onClick={() => (onPick ? onPick(x.w) : go("ekip", { gorunum: "doluluk", hafta: x.w }))} data-tip={`${when(x.w * 7)} haftası: ekip ${pct(x.v)} dolu${x.hot ? `, ${x.hot} kişi payını aşıyor` : ""}`}><small>{pct(x.v)}</small><i><u style={{ height: `${Math.min(1, x.v) * 100}%` }} /></i><b data-t={x.hot ? "kotu" : undefined}>{x.hot || "–"}</b><span>{x.w % 2 === 0 ? when(x.w * 7) : ""}</span></button>)}</div>
}
export const Todo = ({ list, project = true }) => list.length ? <ul className="pj-yap">{list.map((t) => <li key={t.id} data-bitti={t.done || undefined}><input type="checkbox" className="fw-kutucuk" checked={t.done} onChange={() => actions.toggleTask(t.id)} aria-label={`${t.name} bitti`} /><button type="button" className="pj-iki" onClick={() => openTask(t.id)}><b>{t.name}</b>{project && <small><i className="pj-benek" style={{ "--yarn": yarn(t.pr) }} />{t.prName}</small>}</button><Face name={t.who} photo={MEMBER.get(t.p)?.photo} size={24} /><em data-t={t.late ? "kotu" : undefined}>{when(t.d)}</em></li>)}</ul> : <p className="fw-bos">Görev yok</p>

// ── Yol haritası ──
const SPAN = { ceyrek: [-28, 91], alti: [-42, 182], hepsi: [-182, LAST * 7] }
function Road({ rows, sift }) {
  const [span, setSpan] = useState("alti"), [from, to] = SPAN[span], list = rows.filter((p) => p.end > from && p.start < to), late = list.filter((p) => !p.finish.done && p.finish.p80 > p.end + 2)
  return <Card light="yol" name={late.length ? `${num(late.length)} proje gecikebilir` : "Bütün projeler zamanında"} side={<><Key items={[["Biten iş", "kutu", "var(--fv-bar)"], ["Olası gecikme", "kesik", "var(--fv-neg)"], ["Kilometre taşı", "nokta", "var(--ty-ink-3)"]]} /><Pills label="Aralık" value={span} onPick={(v) => v && setSpan(v)} items={[{ id: "ceyrek", label: "3 ay"}, { id: "alti", label: "6 ay"}, { id: "hepsi", label: "Tümü"}]} /></>}>
    {list.length ? <Gantt rows={list} from={from} to={to} group drag boy="2.75rem" /> : <p className="fw-bos">Bu aralıkta proje yok</p>}
    <footer className="fv-foot"><span>Çubuğu sağa sola çek, proje hafta hafta kaysın</span><span>{num(list.length)} proje</span></footer>
  </Card>
}

// ── Bugün ──
function Today({ D, ids }) {
  const jobs = useMemo(() => jobRows(D), [D]), [kind, setKind] = useState(null), mine = jobs.filter((j) => !j.pr || ids.has(j.pr)), list = mine.filter((j) => !kind || j.kind === kind), [few, more] = useFew(list, 5, "iş")
  const days = Array.from({ length: 14 }, (_, i) => i).filter((i) => i % 7 < 5), at = (d) => ({ tasks: D.tasks().filter((t) => t.d === d && ids.has(t.pr)), stones: D.stones().filter((t) => t.d === d && ids.has(t.pr)), leaves: D.s.leaves.filter((l) => d >= l.d0 && d <= l.d1) }), full = (d) => { const x = at(d); return x.tasks.length + x.stones.length > 0 }, [pick, setDay] = useState(null), day = pick ?? days.find((d) => d >= TODAY_D && full(d)) ?? days[0], now = at(day), people = new Set(now.leaves.map((l) => l.p)), busy = now.stones.length + now.tasks.length
  return (
    <div className="fv-altin pj-bugun">
      <Card name={`${num(list.length)} iş seni bekliyor`} light="isler" side={<Pills label="İş türü" value={kind} onPick={setKind} items={KINDS.map((k) => ({ ...k, n: mine.filter((j) => j.kind === k.id).length })).filter((k) => k.n)} />}><Jobs list={few} big />{more}</Card>
      <Card name="Bu hafta ve gelecek hafta" light="hafta">
        <div className="pj-gunler">{days.map((d) => { const x = at(d), dt = dateAt(d), n = x.tasks.length; return <button key={d} type="button" aria-pressed={d === day} data-bugun={d === TODAY_D || undefined} onClick={() => setDay(d)} aria-label={`${when(d)}: ${n} görev${x.stones.length ? `, ${x.stones.length} kilometre taşı` : ""}${x.leaves.length ? `, ${x.leaves.length} kişi izinli` : ""}`} data-tip={`${n} görev${x.stones.length ? `, ${x.stones.length} kilometre taşı` : ""}${x.leaves.length ? `, ${x.leaves.length} izin` : ""}`}><small>{dt.toLocaleDateString("tr", { weekday: "short" })}</small><b>{dt.getDate()}</b><span>{x.stones.length > 0 && <i className="pj-tas" />}{n > 0 && Array.from({ length: Math.min(3, n) }, (_, i) => <i key={i} />)}</span></button> })}</div>
        <div className="fw-govde pj-gun-ic"><h4 className="pj-ara">{day === TODAY_D ? "Bugün" : `${when(day)}, ${weekday(dateAt(day), true)}`}{people.size > 0 && <span className="pj-izinli">izinde {[...people].map((p) => <button key={p} type="button" aria-label={`${MEMBER.get(p).name} izinde`} onClick={() => openPerson(p)}><Face name={MEMBER.get(p).name} photo={MEMBER.get(p).photo} size={26} /></button>)}</span>}</h4>
          {now.stones.map((t) => <button key={t.id} type="button" className="pj-tasla" onClick={() => openStone(t.id)}><i className="pj-tas" /><span className="pj-iki"><b>{t.name}</b><small>{D.project(t.pr).name}</small></span><StoneTag t={t} /></button>)}{now.tasks.length > 0 && <Todo list={now.tasks} />}{!busy && <p className="pj-sakin">Bu güne yazılmış iş yok</p>}</div>
      </Card>
    </div>
  )
}
