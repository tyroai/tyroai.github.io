// Sunum: toplantıya hazır durum. Slaytlar anlatır, Tek sayfa paylaşılır, Kararlar masada çözülür; hepsi canlı plandan.
import { useEffect, useMemo, useState } from "react"
import { createPortal, flushSync } from "react-dom"
import ArrowRight02Icon from "@hugeicons/core-free-icons/ArrowRight02Icon"
import PrinterIcon from "@hugeicons/core-free-icons/PrinterIcon"
import { Button, Face, Icon, dayLong, go, money, num, pct, sum } from "@tyro/ui"
import { MEMBER, PROJECT, TODAY, derive, openPerson, openProject, usePlan, when } from "@/state/index.js"
import { Card, Dot, Export, Health, None, Page, Progress, State, StoneTag, Swatch, healthOf, useLook } from "@/look/parts.jsx"
import { Gantt } from "@/look/Gantt.jsx"
import { applyOne, revertOne, useDecisions } from "./Deck.decide.jsx"
import Deck from "./Deck.jsx"
import "./pages.css"

const LOOKS = [{ id: "slaytlar", label: "Slaytlar" }, { id: "ozet", label: "Tek sayfa" }, { id: "kararlar", label: "Kararlar" }]
export function Report({ at }) {
  const D = usePlan(), [look, setLook] = useLook("sunum", LOOKS), [paper, setPaper] = useState(false), { waiting } = useDecisions(), rows = useMemo(() => D.projects().filter((p) => p.state !== "bitti").sort((a, b) => a.end - b.end), [D])
  useEffect(() => { const off = () => setPaper(false); window.addEventListener("afterprint", off); return () => window.removeEventListener("afterprint", off) }, [])
  const print = () => { flushSync(() => setPaper(true)); setTimeout(() => window.print(), 120) }
  return (
    <Page name="Sunum" sub={`${dayLong(TODAY)} durumu`} flow={look === "kararlar"} className={`pj-sunum is-${look}`} looks={LOOKS} look={look} onLook={setLook}
      acts={look === "ozet" ? <><Export file="Proje durumu" rows={rows} columns={[{ title: "Proje", key: "name", width: 26 }, { title: "Durum", value: (p) => healthOf(p)[1] }, { title: "İlerleme", value: (p) => p.progress, format: "0%" }, { title: "Planlanan bitiş", value: (p) => when(p.end) }, { title: "Olası bitiş", value: (p) => when(p.finish.p80) }]} /><Button kind="ink" icon={PrinterIcon} onClick={print}>Yazdır, PDF</Button></> : null}>
      {look === "slaytlar" ? <Card className="pj-slayt"><Deck at={at} /></Card> : look === "ozet" ? <div className="pj-masa"><Sheet D={D} rows={rows} /></div> : <Decide D={D} waiting={waiting} />}
      {paper && createPortal(<div className="pj-basim ty" data-ty-app="project" data-ty-theme="light"><Sheet D={D} rows={rows} /></div>, document.body)}
    </Page>
  )
}

// ── Tek sayfa: yazdırılınca bir A4 ──
function Sheet({ D, rows }) {
  const t = D.totals(), late = rows.filter((p) => p.finish.late > 0.5), stones = D.stones().filter((x) => !x.done).slice(0, 5), { all, undo } = useDecisions(), wait = all.filter((x) => !undo[x.id]), every = D.projects(), eac = sum(every, (p) => p.budget.eac), cap = sum(every, (p) => p.budget.cap)
  return <article className="pj-kagit" data-light="kagit">
    <header><div><h3>Proje durumu</h3><p>{dayLong(TODAY)}</p></div><b>tyro project</b></header>
    <p className="pj-manset">{late.length ? <>{num(rows.length)} projeden <b>{num(late.length)} tanesi</b> gecikebilir, {num(t.squeezed)} kişi sıkışık</> : <>{num(rows.length)} projenin hepsi zamanında</>}</p>
    <dl className="pj-kagit-rakam"><div><dt>Süren proje</dt><dd>{num(t.active)}</dd></div><div><dt>Ekip doluluğu</dt><dd>{pct(t.occupancy)}</dd></div><div><dt>Gecikebilecek adım</dt><dd>{num(D.atRisk().length)}</dd></div><div><dt>Bitişte beklenen</dt><dd>{money(eac)}</dd></div><div><dt>{eac > cap ? "Tavanı aşan" : "Tavana kalan"}</dt><dd data-t={eac > cap ? "kotu" : "iyi"}>{money(Math.abs(cap - eac))}</dd></div></dl>
    <div className="pj-kagit-yol"><Gantt rows={rows} from={-42} to={196} boy="1.75rem" side="13rem" kilim={14} stones={false} /></div>
    <table><thead><tr><th>Proje</th><th>Yürüten</th><th>Durum</th><th>İlerleme</th><th>Planlanan</th><th>Olası bitiş</th><th>Bütçe</th></tr></thead><tbody>{rows.map((p) => <tr key={p.id}><td><button type="button" onClick={() => openProject(p.id)}><Dot pr={p.id} link={false} /></button></td><td>{MEMBER.get(p.lead).name}</td><td><Health p={p} /></td><td><Progress p={p} /></td><td>{when(p.end)}</td><td data-t={p.finish.slip > 2 ? "kotu" : undefined}>{when(p.finish.p80)}</td><td data-t={p.budget.bust ? "kotu" : undefined}>{pct(p.budget.ratio)}</td></tr>)}</tbody></table>
    <div className="pj-kagit-alt"><section><h4>Sıradaki kilometre taşları</h4><ul>{stones.map((x) => <li key={x.id}><b>{when(x.d)}</b><span>{x.name}<small>{PROJECT.get(x.pr).name}</small></span><StoneTag t={x} /></li>)}</ul></section><section><h4>Karar bekleyenler</h4>{wait.length ? <ul>{wait.map((x) => <li key={x.id}><span>{x.brief[0]}<small>{x.brief[1]}</small></span><em>{x.fix.label}</em></li>)}</ul> : <p>Bekleyen karar yok</p>}</section></div>
  </article>
}

// ── Kararlar: uygulanınca ne değişir ──
const KIND = { sikisan: "Ekip", kopan: "İzin", kapasite: "Kapasite", kayan: "Takvim" }
const SCALE = [["Sıkışan kişi", (t) => num(t.squeezed), (t) => t.squeezed], ["Gecikebilecek proje", (t) => num(t.late), (t) => t.late], ["Gecikebilecek kilometre taşı", (t) => num(t.atRisk), (t) => t.atRisk], ["Ekip doluluğu", (t) => pct(t.occupancy), (t) => Math.round(t.occupancy * 100), true], ["Beklenen harcama", (t) => money(t.eac), (t) => Math.round(t.eac / 1e4)]]
function Decide({ D }) {
  const { all, undo } = useDecisions(), [on, setOn] = useState(null), x = all.find((q) => q.id === on) ?? all.find((q) => !undo[q.id]) ?? all[0], done = x && undo[x.id], now = D.totals(), then = useMemo(() => { if (!x || undo[x.id]) return null; const S = x.fix.apply(D.s); return S ? derive(S).totals() : null }, [x?.id, D, done]) // eslint-disable-line
  if (!x) return <Card><None>Bekleyen karar yok, plan yolunda</None></Card>
  const rows = SCALE.map(([name, f, v, flat]) => ({ name, was: f(now), will: then && f(then), good: flat ? undefined : then && v(then) < v(now) ? "iyi" : "kotu" })).filter((r) => then && r.was !== r.will)
  return <div className="fv-altin pj-bugun">
    <Card light="kararlar" name={`${num(all.filter((q) => !undo[q.id]).length)} karar bekliyor`} side={all.filter((q) => !undo[q.id]).length > 1 && <Button size="sm" onClick={() => { for (const q of all) if (!undo[q.id]) applyOne(q) }}>Hepsini uygula</Button>}><ul className="pj-karar">{all.map((q) => <li key={q.id} data-bitti={undo[q.id] ? "" : undefined} aria-current={q.id === x.id || undefined}>
      <button type="button" className="pj-karar-ad" onClick={() => setOn(q.id)}>{q.p ? <Face name={MEMBER.get(q.p).name} photo={MEMBER.get(q.p).photo} size={44} tip={false} /> : <Swatch id={q.pr} size={44} />}<span><small>{KIND[q.kind]}</small><b>{q.brief[0]}</b><span>{undo[q.id] ? q.fix.done : q.brief[1]}</span></span></button>
      {undo[q.id] ? <Button kind="ghost" onClick={() => revertOne(q)}>Geri al</Button> : <Button kind={q.id === x.id ? "ink" : "soft"} onClick={() => { setOn(q.id); applyOne(q) }}>{q.fix.label}</Button>}
    </li>)}</ul></Card>
    <Card light="etki" name={done ? "Uygulandı" : "Uygulanınca ne değişir?"} side={<button type="button" className="fv-more" onClick={() => (x.p ? openPerson(x.p) : openProject(x.pr))}>{x.p ? "Kişiyi aç" : "Projeyi aç"}</button>}><div className="fw-govde pj-etkiler">
      <p className="pj-cumle">{done ? x.fix.done : x.text}</p>
      {!done && (rows.length ? <ul>{rows.map((r) => <li key={r.name}><span>{r.name}</span><b>{r.was}</b><Icon of={ArrowRight02Icon} size={15} /><b data-t={r.good}>{r.will}</b></li>)}</ul> : <p className="pj-sakin">Özet rakamları değişmiyor</p>)}
      {done && <State t="iyi">Plan güncellendi</State>}
    </div><footer className="fv-foot"><span>Her karar geri alınır</span><button type="button" className="fv-more" onClick={() => go("sunum/6", { gorunum: "slaytlar" })}>Slaytta göster</button></footer></Card>
  </div>
}
