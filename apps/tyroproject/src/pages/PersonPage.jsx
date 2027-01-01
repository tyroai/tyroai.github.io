// Kişinin sayfası: haftaları, projeleri, görevleri, izinleri. İzin eklemeden önce kimi geciktireceği görünür.
import { useEffect, useMemo, useState } from "react"
import Cancel01Icon from "@hugeicons/core-free-icons/Cancel01Icon"
import { Button, Face, Field, Input, Segmented, go, iso, month, num, parseIso, pct, sum } from "@tyro/ui"
import { MEMBER, NEAR, PROJECT, SKILLS, TODAY, TODAY_D, actions, addLeave, dOf, dateAt, derive, openProject, setQuery, toWorkday, usePlan, when, yarn } from "@/state/index.js"
import { Card, Detail, Fill, Key, More, Proj, State, days } from "@/look/parts.jsx"
import { useTab } from "@/state/route.js"
import { Todo } from "./Overview.jsx"
import { AddTask, List as TaskList } from "./Tasks.jsx"
import { toneOf } from "./Team.jsx"
import "./pages.css"

const KINDS = ["Yıllık izin", "Eğitim"], LEVEL = ["", "temel", "iyi", "uzman"]
const workOf = (a, b) => { let n = 0; for (let d = a; d <= b; d++) if (toWorkday(d) === d) n++; return n }

export function PersonPage({ id }) {
  const D = usePlan(), p = D.person(id), all = useMemo(() => D.tasks().filter((t) => t.p === id), [D, id]), open = all.filter((t) => !t.done), hours = p.projects.reduce((s, x) => s + x.hours, 0), next = p.leaves.filter((l) => l.d1 >= TODAY_D).sort((a, b) => a.d0 - b.d0)[0], [t, w] = toneOf(p), tabs = [{ id: "ozet", label: "Özet" }, { id: "gorevler", label: "Görevler", n: open.length }, { id: "izinler", label: "İzinler", n: p.leaves.length }], tab = useTab(tabs)
  return (
    <Detail home="ekip" setQuery={setQuery} tabs={tabs} tab={tab} tall={tab === "ozet"} mark={<Face name={p.name} photo={p.photo} size={64} tip={false} />} name={p.name} tags={<State t={t}>{w}</State>} sub={`${p.role}, ${p.city}`}
      acts={<><Button onClick={() => setQuery({ sekme: "izinler" })}>İzin ekle</Button><AddTask p={id} /></>}
      kpis={[
        { name: "12 haftada doluluk", v: pct(p.occupancy), note: p.occupancy > 0.9 ? "neredeyse hiç boşluk yok" : p.occupancy < 0.5 ? "yeni işe yeri var" : "rahat" }, { name: "Haftada boş", v: `${num(p.room * 0.4)} saat`, note: `payı haftada ${num(p.base * 0.4)} saat` },
        { name: "En dolu hafta", v: p.squeeze ? pct(p.squeeze.peak) : pct(Math.max(...p.near)), note: p.squeeze ? `${when(p.squeeze.peakW * 7)} haftası` : "payının içinde" }, { name: "Önündeki iş", v: `${num(hours)} saat`, note: `${num(p.projects.length)} projede` },
        { name: "Açık görev", v: num(open.length), note: open.some((x) => x.late) ? `${num(open.filter((x) => x.late).length)} tanesi gecikti` : "gecikeni yok", onClick: () => setQuery({ sekme: "gorevler" }) }, { name: "Sıradaki izin", v: next ? when(next.d0) : "–", note: next ? `${next.kind}, ${workOf(next.d0, next.d1)} iş günü` : "planlı izin yok", onClick: () => setQuery({ sekme: "izinler" }) },
      ]}>
      {tab === "ozet" ? <Summary D={D} p={p} open={open} /> : tab === "gorevler" ? <TaskList rows={all} /> : <Leaves D={D} p={p} />}
    </Detail>
  )
}

function Summary({ D, p, open }) {
  const ease = useMemo(() => { if (!p.bulges.length) return null; const b = actions.previewBalance({ only: p.id }); return b.moves.length ? b : null }, [D, p.id]) // eslint-disable-line
  return <div className="fw-on2 pj-kisi">
    <Card style={{ "--s": 8 }} light="haftalar" name="Önündeki haftalar" side={<More onClick={() => go("ekip", { gorunum: "tezgah", kisi: p.id })}>Atamalarda göster</More>}><WeekBars D={D} id={p.id} />
      {ease && <footer className="pj-hafif"><span><b>{PROJECT.get(ease.moves[0].pr).name}</b> işinin bir kısmını {ease.moves[0].to !== p.id ? `${MEMBER.get(ease.moves[0].to).first} alabilir` : `${Math.abs(ease.moves[0].by)} hafta kaydırmak yeter`}</span><Button size="sm" kind="ink" onClick={() => actions.applyBalance(ease)}>Hafiflet</Button></footer>}</Card>
    <Card style={{ "--s": 4 }} light="beceriler" name="Becerileri"><div className="fw-govde"><ul className="fw-sira" style={{ "--k": "minmax(0,1fr) 38% 3.25rem" }}>{Object.entries(p.skills).sort((a, b) => b[1] - a[1]).map(([k, n]) => <li key={k}><button type="button" data-tip="Bu beceriye sahip herkes" onClick={() => go("ekip", { gorunum: "kisiler", beceri: k })}><span>{SKILLS[k]}</span><Fill v={n / 3} /><em>{LEVEL[n]}</em></button></li>)}</ul></div></Card>
    <Card style={{ "--s": 6 }} light="projeler" name="Projeleri" side={<span className="ty-3 ty-s">kalan saat</span>}><div className="fw-govde">{p.projects.length ? <ul className="fw-sira" style={{ "--k": "minmax(0,1.2fr) minmax(0,1fr) 4.25rem" }}>{[...p.projects].sort((a, b) => b.hours - a.hours).map((x) => <li key={x.pr}><button type="button" onClick={() => openProject(x.pr, "ekip")}><Proj p={D.project(x.pr)} s={30} link={false} sub={`${when(x.w0 * 7)} – ${when(x.w1 * 7 + 4)}`} /><Fill v={x.hours / Math.max(...p.projects.map((y) => y.hours))} tone={yarn(x.pr)} /><em>{num(x.hours)}<small>%{x.pct} pay</small></em></button></li>)}</ul> : <p className="fw-bos">Önünde proje yok, yeni işe hazır</p>}</div></Card>
    <Card style={{ "--s": 6 }} light="gorevler" name="Görevleri" side={<More onClick={() => setQuery({ sekme: "gorevler" })}>{num(open.length)} açık görev</More>}><div className="fw-govde"><Todo list={open.slice(0, 8)} /></div></Card>
  </div>
}
/** 16 haftanın sütunları: her parça bir proje, çizgi kişinin payı */
export function WeekBars({ D, id, n = 16 }) {
  const ws = Array.from({ length: n }, (_, w) => ({ w, c: D.cell(id, w) })), top = Math.max(1.15, ...ws.map((x) => x.c.v)) * 1.06, prs = [...new Set(ws.flatMap((x) => x.c.segs.map((s) => s.pr)))]
  return <><div className="pj-sutunlar" style={{ "--n": n, "--tavan": `${(1 / top) * 100}%` }}><div className="pj-sutun-ic">{ws.map(({ w, c }) => <button key={w} type="button" data-t={c.v > 1.02 ? "kotu" : undefined} onClick={() => go("ekip", { gorunum: "doluluk", sec: `${id}.${w}` })} aria-label={`${when(w * 7)}: ${pct(c.v)}`} data-tip={`${when(w * 7)} haftası, ${pct(c.v)}: ${c.segs.map((s) => PROJECT.get(s.pr).name).join(", ") || "işi yok"}`}>
    <small>{c.v >= 0.05 ? pct(c.v) : ""}</small><span style={{ height: `${(c.v / top) * 100}%` }}>{c.away > 0 && <i data-izin="" style={{ flexGrow: c.away }} />}{prs.filter((pr) => c.segs.some((s) => s.pr === pr)).map((pr) => <i key={pr} style={{ flexGrow: sum(c.segs.filter((s) => s.pr === pr), (s) => s.pct), background: yarn(pr) }} />)}</span></button>)}<s><em>payı</em></s></div>
    <div className="pj-sutun-alt">{ws.map(({ w }) => { const d = dateAt(w * 7); return <span key={w} data-on={w === 0 || undefined}>{d.getDate()}{(w === 0 || d.getDate() <= 7) && <b>{month(d)}</b>}</span> })}</div></div>
    <div className="pj-alt-lej"><Key items={[...prs.slice(0, 5).map((pr) => [PROJECT.get(pr).name, "kutu", yarn(pr)]), ...(ws.some((x) => x.c.away) ? [["İzin", "tarama", "var(--fv-rest)"]] : [])]} /></div></>
}

// ── İzinler ──
function Leaves({ D, p }) {
  const first = useMemo(() => { let w = 1; for (let i = 1; i < NEAR - 1; i++) if (D.cell(p.id, i).v < D.cell(p.id, w).v && !D.cell(p.id, i).away) w = i; return [toWorkday(w * 7), w * 7 + 4] }, [p.id]) // eslint-disable-line
  const [off, setOff] = useState(first), [kind, setKind] = useState(KINDS[0]), [cost, setCost] = useState(null), bad = off[1] < off[0], rows = [...p.leaves].sort((a, b) => a.d0 - b.d0)
  const P = useMemo(() => (bad ? D : derive(addLeave(D.s, p.id, off[0], off[1], kind))), [D, off, kind, bad, p.id]), hot = P.bulgesOf(p.id).filter((b) => b.w1 >= 0 && !D.bulgesOf(p.id).some((x) => x.id === b.id))
  // Ağır hesap (bitiş tahmini) yalnız el durunca
  useEffect(() => { setCost(null); if (bad) return undefined; const t = setTimeout(() => setCost(p.projects.map((x) => ({ pr: x.pr, n: P.finish(x.pr).p80 - D.finish(x.pr).p80 })).filter((x) => x.n > 0).sort((a, b) => b.n - a.n)), 220); return () => clearTimeout(t) }, [P, D, bad]) // eslint-disable-line
  const date = (i) => <Input type="date" value={iso(dateAt(off[i]))} min={iso(TODAY)} onChange={(v) => { const d = v && dOf(parseIso(v)); if (d == null || d === "") return; setOff(i ? [off[0], d] : [d, Math.max(d, off[1])]) }} />
  return <div className="fw-iki" style={{ "--yan": "25rem" }}>
    <div className="fw-yig" style={{ "--r": "minmax(18rem,1.2fr) minmax(0,1fr)" }}><Card light="haftalar" name={`İzinle birlikte haftaları`}><WeekBars D={P} id={p.id} /></Card>
      <Card light="izinler" name="Planlı izinleri"><div className="fw-govde">{rows.length ? <ul className="fw-sira" style={{ "--k": "minmax(0,1fr) auto auto" }}>{rows.map((l) => <li key={l.id}><div><span className="pj-iki"><b>{when(l.d0)} – {when(l.d1)}</b><small>{l.kind}</small></span><em>{workOf(l.d0, l.d1)} gün</em><Button size="sm" kind="ghost" icon={Cancel01Icon} aria-label="İzni sil" tip="İzni sil" onClick={() => actions.dropLeave(l.id)} /></div></li>)}</ul> : <p className="fw-bos">Planlı izni yok</p>}</div></Card></div>
    <Card light="izin-ekle" name="İzin ekle"><form className="pj-form pj-izin" onSubmit={(e) => { e.preventDefault(); if (!bad) actions.addLeave(p.id, off[0], off[1], kind) }}>
      <Segmented label="İzin türü" options={KINDS} value={kind} onChange={setKind} />
      <div className="pj-iki-alan"><Field label="İlk gün">{date(0)}</Field><Field label="Son gün">{date(1)}</Field></div>
      <h4 className="pj-ara">{bad ? "Son gün ilk günden önce olamaz" : `${workOf(off[0], off[1])} iş günü izin olursa`}</h4>
      {!bad && <ul className="fw-sira" style={{ "--k": "minmax(0,1fr) auto" }}>
        {hot.length > 0 && <li><div><span>Kendi haftası sıkışır</span><em data-t="kotu">{pct(hot[0].peak)}</em></div></li>}
        {cost?.map((x) => <li key={x.pr}><div><span>{PROJECT.get(x.pr).name}</span><em data-t="kotu">{days(x.n)}</em></div></li>)}
        {cost && !cost.length && !hot.length && <li><div><span>Hiçbir iş gecikmez</span><State t="iyi">Uygun</State></div></li>}
      </ul>}
      <Button kind="ink" type="submit" disabled={bad}>İzni ekle</Button>
    </form></Card>
  </div>
}
