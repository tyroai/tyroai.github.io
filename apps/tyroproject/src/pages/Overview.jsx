// Genel bakış: işin bütünü tek bakışta. Pano rakamları, Yol haritası zamanı, Bugün yapılacakları gösterir.
import { useMemo, useState } from "react"
import { Button, Face, dayLong, go, money, num, pct, sum, toast, weekday } from "@tyro/ui"
import { Jobs, Kpi } from "@tyro/ui/work.jsx"
import { AREAS, KINDS, LAST, MEMBER, NEAR, TEAM, TODAY, TODAY_D, actions, dateAt, jobsNow, openPerson, openProject, openStone, openTask, setQuery, usePlan, when, yarn } from "@/state/index.js"
import { AREA_PICK, Bar, Card, Dot, Export, Fill, Health, Key, More, Page, Pills, Progress, Proj, StepTag, STEPS, StoneTag, Swatch, heat, healthOf, hitsOf, useLook, useProjects } from "@/look/parts.jsx"
import { Gantt } from "@/look/Gantt.jsx"
import { useSift } from "@/state/route.js"
import "./pages.css"

const LOOKS = [{ id: "pano", label: "Pano" }, { id: "yol", label: "Yol haritası" }, { id: "bugun", label: "Bugün" }]
/** İş listesi satırları: simge ve tek dokunuşla çözüm */
export const jobRows = (D) => jobsNow(D).map((j) => ({ ...j, mark: j.p ? <Face name={MEMBER.get(j.p).name} photo={MEMBER.get(j.p).photo} size={34} tip={false} /> : <Swatch id={j.pr} size={34} />, run: j.run ? () => { const undo = j.run(); if (undo) toast(j.done, { undo }) } : j.open }))

export function Overview() {
  const D = usePlan(), sift = useSift(), [look, setLook] = useLook("genel", LOOKS), rows = useProjects(D, sift), View = { pano: Board, yol: Road, bugun: Today }[look]
  return (
    <Page name="Genel bakış" sub={`${dayLong(TODAY)}, ${weekday(TODAY)}`} className={`pj-genel is-${look}`} looks={LOOKS} look={look} onLook={setLook}
      acts={<Export file="Proje özeti" rows={rows} columns={[{ title: "Proje", key: "name", width: 26 }, { title: "Konu", key: "areaName", width: 18 }, { title: "Durum", value: (p) => healthOf(p)[1] }, { title: "İlerleme", value: (p) => p.progress, format: "0%" }, { title: "Planlanan bitiş", value: (p) => dateAt(p.end), format: "dd.mm.yyyy" }, { title: "Olası bitiş", value: (p) => dateAt(p.finish.p80), format: "dd.mm.yyyy" }, { title: "Tavan", value: (p) => p.budget.cap, format: "#,##0" }, { title: "Beklenen", value: (p) => Math.round(p.budget.eac), format: "#,##0" }]} />}
      bar={<Bar sift={sift} find="Proje, kişi, görev ara" hits={hitsOf()} picks={[AREA_PICK]} />}>
      <View {...{ D, rows, sift }} />
    </Page>
  )
}

// ── Pano ──
function Board({ D, rows, sift }) {
  const live = rows.filter((p) => p.state !== "bitti"), on = live.filter((p) => p.state === "suruyor"), ids = new Set(rows.map((p) => p.id)), t = D.totals(), cap = sum(rows, (p) => p.budget.cap), spent = sum(rows, (p) => p.budget.spent), eac = sum(rows, (p) => p.budget.eac), late = live.filter((p) => p.finish.late > 0.5), jobs = useMemo(() => jobRows(D), [D]), shown = jobs.filter((j) => !j.pr || ids.has(j.pr))
  const stones = D.stones().filter((x) => !x.done && ids.has(x.pr)), risk = stones.filter((x) => x.risk), order = [...live].sort((a, b) => a.end - b.end), tasks = D.tasks().filter((x) => ids.has(x.pr)), open = tasks.filter((x) => !x.done)
  return (
    <div className="pj-pano">
      <div className="fw-kpis" data-light="rakam">
        <Kpi name="Süren proje" v={num(on.length)} note={`${num(live.length - on.length)} sırada, ${num(rows.length - live.length)} bitti`} onClick={() => go("projeler")} />
        <Kpi name="Zamanında giden" v={live.length ? pct(1 - late.length / live.length) : "–"} note={late.length ? `${num(late.length)} proje gecikebilir` : "gecikecek proje yok"} onClick={() => go("projeler", { durum: "riskli" })} />
        <Kpi name="Gecikebilecek adım" v={num(risk.length)} note="önümüzdeki 45 gün" onClick={() => go("taslar", { gorunum: "liste", durum: "riskli" })} />
        <Kpi name="Ekip doluluğu" v={pct(t.occupancy)} note={`haftada ${num(t.freeHours / NEAR)} saat boş`} onClick={() => go("ekip")} />
        <Kpi name="Sıkışan kişi" v={num(t.squeezed)} note={`${num(TEAM.length)} kişilik ekipte`} onClick={() => go("ekip", { durum: "sikisan" })} />
        <Kpi name="Harcanan bütçe" v={money(spent)} note={cap ? `tavanın ${pct(spent / cap)} kadarı` : ""} onClick={() => go("butce")} />
      </div>
      <Card className="p-yol" light="yol" name="Projeler nerede?" side={<><Key items={[["Biten iş", "kutu", "var(--fv-bar)"], ["Olası gecikme", "kesik", "var(--fv-neg)"]]} /><More onClick={() => setQuery({ gorunum: "yol" })}>Yol haritası</More></>}>
        <Gantt rows={order} from={-63} to={182} boy="2.5rem" side="14.5rem" kilim={22} stones={false} />
      </Card>
      <Card className="p-isler" name="Yapılacaklar" light="isler" side={<More onClick={() => setQuery({ gorunum: "bugun" })}>{num(shown.length)} iş</More>}><div className="fw-govde"><Jobs list={shown} n={7} /></div></Card>
      <Card className="p-dolu" name="Ekip doluluğu, 12 hafta" light="doluluk" side={<More onClick={() => go("ekip")}>Ekibi aç</More>}><Load D={D} /><footer className="fv-foot"><span>Kırmızı sayı, o hafta payını aşan kişi</span></footer></Card>
      <Card className="p-tas" name="Sıradaki kilometre taşları" light="taslar" side={<More onClick={() => go("taslar")}>Hepsi</More>}><div className="fw-govde"><ul className="fw-sira" style={{ "--k": "2.75rem minmax(0,1fr) auto" }}>{stones.slice(0, 5).map((x) => <li key={x.id}><button type="button" onClick={() => openStone(x.id)}><Day d={x.d} /><span className="pj-iki"><b>{x.name}</b><small><i className="pj-benek" style={{ "--yarn": yarn(x.pr) }} />{D.project(x.pr).name}</small></span><StoneTag t={x} /></button></li>)}</ul></div></Card>
      <Card className="p-para" name="Bütçesi en dolu projeler" light="butce" side={<More onClick={() => go("butce")}>Bütçeyi aç</More>}><div className="fw-govde"><ul className="fw-sira" style={{ "--k": "minmax(0,1fr) auto" }}>{[...live].sort((a, b) => b.budget.ratio - a.budget.ratio).slice(0, 5).map((p) => <li key={p.id}><button type="button" onClick={() => openProject(p.id, "butce")}><span className="pj-para"><span>{p.name}</span><Spend b={p.budget} /></span><em data-t={p.budget.bust ? "kotu" : undefined}>{pct(p.budget.ratio)}<small>{money(p.budget.cap)}</small></em></button></li>)}</ul></div><footer className="fv-foot"><span>Bitişte beklenen</span><b>{money(eac)}</b></footer></Card>
      <Card className="p-konu" name="Konulara göre" light="konular"><div className="fw-govde"><Areas rows={rows} on={sift.konu} /></div></Card>
      <Card className="p-gorev" name="Yaklaşan görevler" light="gorevler" side={<More onClick={() => go("gorevler")}>{num(open.length)} açık görev</More>}><Steps tasks={tasks} /><div className="fw-govde"><Todo list={open.slice(0, 5)} /></div></Card>
    </div>
  )
}
export const Day = ({ d }) => { const x = dateAt(d); return <span className="pj-gun" data-gec={d < TODAY_D || undefined}><b>{x.getDate()}</b><small>{x.toLocaleDateString("tr", { month: "short" })}</small></span> }
/** Harcanan (koyu), beklenen (açık), tavan çentiği */
export const Spend = ({ b }) => { const top = Math.max(b.cap, b.eac) * 1.04; return <span className="pj-harca" data-tip={`Harcanan ${money(b.spent)}, bitişte ${money(b.eac)}, tavan ${money(b.cap)}`}><i style={{ width: `${(b.eac / top) * 100}%` }} data-t={b.bust ? "kotu" : undefined} /><u style={{ width: `${(b.spent / top) * 100}%` }} /><s style={{ left: `${(b.cap / top) * 100}%` }} /></span> }
/** Haftalık doluluk: sütun boyu ekip doluluğu, altındaki sayı payını aşan kişi */
export function Load({ D, n = 12, onPick }) {
  const ws = Array.from({ length: n }, (_, w) => ({ w, v: D.occupancy(w, w), hot: TEAM.filter((t) => D.cell(t.id, w).v > 1.02).length }))
  return <div className="pj-yuk" style={{ "--n": n }}>{ws.map((x) => <button key={x.w} type="button" onClick={() => (onPick ? onPick(x.w) : go("ekip", { gorunum: "doluluk", hafta: x.w }))} data-tip={`${when(x.w * 7)} haftası: ekip ${pct(x.v)} dolu${x.hot ? `, ${x.hot} kişi payını aşıyor` : ""}`}><small>{pct(x.v)}</small><i><u style={{ height: `${Math.min(1, x.v) * 100}%` }} /></i><b data-t={x.hot ? "kotu" : undefined}>{x.hot || "–"}</b><span>{x.w === 0 ? "Bu hf." : x.w % 2 === 0 ? when(x.w * 7) : ""}</span></button>)}</div>
}
function Areas({ rows, on }) {
  return <table className="pj-konular"><thead><tr><th>Konu</th><th>Proje</th><th>İlerleme</th><th>Bütçe</th><th>Gecikebilir</th></tr></thead><tbody>{AREAS.map((a) => { const ps = rows.filter((p) => p.area === a.id), live = ps.filter((p) => p.state !== "bitti"), h = sum(ps, (p) => p.hours), late = live.filter((p) => p.finish.late > 0.5).length, cap = sum(ps, (p) => p.budget.cap); return ps.length > 0 && <tr key={a.id} onClick={() => setQuery({ konu: on === a.id ? null : a.id })}><td><button type="button" className="pj-ad"><i className="pj-benek" style={{ "--yarn": `var(${a.color})` }} /><span>{a.name}</span></button></td><td>{num(live.length)}<small> / {num(ps.length)}</small></td><td><span className="pj-iler" style={{ "--yarn": `var(${a.color})` }}><i><u style={{ width: `${(sum(ps, (p) => p.hours * p.progress) / h) * 100}%` }} /></i><b>{pct(sum(ps, (p) => p.hours * p.progress) / h)}</b></span></td><td>{money(cap)}</td><td data-t={late ? "kotu" : undefined}>{late || "–"}</td></tr> })}</tbody></table>
}
export const Steps = ({ tasks }) => { const n = tasks.length || 1; return <div className="pj-adimlar">{STEPS.map((s) => { const k = tasks.filter((t) => t.step === s.id).length; return k > 0 && <button key={s.id} type="button" style={{ flexGrow: k / n, "--tone": s.tone }} onClick={() => go("gorevler", { durum: s.id })} data-tip={`${s.label}: ${k} görev`}><i /><span>{s.label} <b>{k}</b></span></button> })}</div> }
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
function Today({ D, rows }) {
  const jobs = useMemo(() => jobRows(D), [D]), ids = new Set(rows.map((p) => p.id)), [kind, setKind] = useState(null), [day, setDay] = useState(TODAY_D > 4 ? 7 : TODAY_D), list = jobs.filter((j) => (!j.pr || ids.has(j.pr)) && (!kind || j.kind === kind))
  const days = Array.from({ length: 14 }, (_, i) => i).filter((i) => i % 7 < 5), at = (d) => ({ tasks: D.tasks().filter((t) => t.d === d && ids.has(t.pr)), stones: D.stones().filter((t) => t.d === d && ids.has(t.pr)), leaves: D.s.leaves.filter((l) => d >= l.d0 && d <= l.d1) }), now = at(day), late = D.tasks().filter((t) => t.late && ids.has(t.pr)), people = new Set(now.leaves.map((l) => l.p))
  return (
    <div className="fw-iki" style={{ "--yan": "minmax(20rem, 42%)" }}>
      <Card name={`${num(list.length)} iş seni bekliyor`} light="isler" side={<Pills label="İş türü" value={kind} onPick={setKind} items={KINDS.map((k) => ({ ...k, n: jobs.filter((j) => j.kind === k.id).length })).filter((k) => k.n)} />}><div className="fw-govde"><Jobs list={list} big /></div></Card>
      <div className="fw-yig">
        <Card name="Bu hafta ve gelecek hafta" light="hafta" side={<Key items={[["Görev", "nokta", "var(--fv-bar)"], ["Kilometre taşı", "nokta", "var(--ty-ink)"], ["İzin", "nokta", "var(--fv-warn)"]]} />}>
          <div className="pj-gunler">{days.map((d) => { const x = at(d), dt = dateAt(d); return <button key={d} type="button" aria-pressed={d === day} data-bugun={d === TODAY_D || undefined} onClick={() => setDay(d)} aria-label={`${when(d)}: ${x.tasks.length} görev`}><small>{dt.toLocaleDateString("tr", { weekday: "short" })}</small><b>{dt.getDate()}</b><span>{x.tasks.length > 0 && <i style={{ "--r": "var(--fv-bar)" }}>{x.tasks.length}</i>}{x.stones.length > 0 && <i style={{ "--r": "var(--ty-ink)" }}>{x.stones.length}</i>}{x.leaves.length > 0 && <i style={{ "--r": "var(--fv-warn)" }}>{x.leaves.length}</i>}</span></button> })}</div>
        </Card>
        <Card name={when(day)} side={people.size > 0 && <span className="pj-izinli">İzinde {[...people].map((p) => <button key={p} type="button" onClick={() => openPerson(p)}><Face name={MEMBER.get(p).name} photo={MEMBER.get(p).photo} size={24} /></button>)}</span>}>
          <div className="fw-govde">{now.stones.map((t) => <button key={t.id} type="button" className="pj-tasla" onClick={() => openStone(t.id)}><i className="pj-tas" /><span className="pj-iki"><b>{t.name}</b><small>{D.project(t.pr).name}</small></span><StoneTag t={t} /></button>)}<Todo list={now.tasks} />{late.length > 0 && <><h4 className="pj-ara">Günü geçenler</h4><Todo list={late} /></>}</div>
        </Card>
      </div>
    </div>
  )
}
