// Kişi merceği: ipliği (12 hafta), üstünde izin bandı; projeleri, becerileri, işleri. İzin önce bantta denenir, tezgâh anında tepki verir.
import { useEffect, useMemo, useState } from "react"
import AirplaneTakeOff01Icon from "@hugeicons/core-free-icons/AirplaneTakeOff01Icon"
import Cancel01Icon from "@hugeicons/core-free-icons/Cancel01Icon"
import FlowConnectionIcon from "@hugeicons/core-free-icons/FlowConnectionIcon"
import { Button, Delta, Face, Lens, Num, Segmented, Tag, go, num, pct } from "@tyro/ui"
import { MEMBER, NEAR, PROJECT, SKILLS, TODAY_D, actions, addLeave, derive, openProject, plan, scene, toWorkday, usePlan, when, yarn } from "../state/index.js"
import { Strip } from "../motif/Strip.jsx"
import { Swatch } from "../motif/Swatch.jsx"
import { Part } from "./Project.jsx"
import "./Person.css"

const KINDS = ["Yıllık izin", "Eğitim"]
const TONE = { bad: ["bad", "Sıkışık"], warn: ["warn", "Dolu"], good: ["good", "Rahat"], off: ["off", "Boşta"] }
/** İznin iş günü sayısı */
const workOf = (a, b) => { let n = 0; for (let d = a; d <= b; d++) if (toWorkday(d) === d) n++; return n }

export default function Person({ id, onClose }) {
  const D = usePlan(), p = D.person(id), [off, setOff] = useState(null), [kind, setKind] = useState(KINDS[0]), [cost, setCost] = useState(null)
  useEffect(() => { setOff(null); setCost(null) }, [id])
  // Önizleme: izin eklenmiş gibi
  const P = useMemo(() => (off ? derive(addLeave(D.s, id, off[0], off[1], kind)) : D), [D, off, id, kind])
  const hot = P.bulgesOf(id).filter((b) => b.w1 >= 0), peak = hot.reduce((a, b) => (b.peak > (a?.peak ?? 0) ? b : a), null)
  // Ağır olan (bitiş tahmini) yalnız el durunca
  useEffect(() => {
    setCost(null)
    if (!off) return undefined
    const t = setTimeout(() => setCost(p.projects.map((x) => ({ pr: x.pr, days: P.finish(x.pr).p80 - D.finish(x.pr).p80 })).filter((x) => x.days > 0).sort((a, b) => b.days - a.days)[0] ?? { days: 0 }), 260)
    return () => clearTimeout(t)
  }, [off, P, D]) // eslint-disable-line
  const fix = useMemo(() => { if (off || !p.bulges.length) return null; const b = actions.previewBalance({ only: id }); return b.moves.length ? b : null }, [D, id, !!off]) // eslint-disable-line
  // Taslak açıkken Esc merceği değil taslağı kapatır
  useEffect(() => { if (!off) return undefined; const f = (e) => { if (e.key === "Escape") { e.preventDefault(); e.stopImmediatePropagation(); setOff(null) } }; window.addEventListener("keydown", f, true); return () => window.removeEventListener("keydown", f, true) }, [!!off]) // eslint-disable-line
  const start = () => { // en yakın boş haftadan başlar
    let w = 1
    for (let i = 1; i < NEAR - 1; i++) if (D.cell(id, i).v < D.cell(id, w).v && !D.cell(id, i).away) w = i
    setOff([toWorkday(w * 7), w * 7 + 4])
  }
  const add = () => { actions.addLeave(id, off[0], off[1], kind); setOff(null) }
  const show = () => { scene.set((s) => ({ ...s, pr: null })); go("tezgah", { kisi: id }) }
  const here = /^#\/?(tezgah|$|\?)/.test(window.location.hash) // zaten tezgâhtaysa düğme gereksiz
  const first = (m) => MEMBER.get(m).first, move = fix?.moves[0]
  return (
    <Lens open id={id} title={p.name} sub={`${p.role} · ${p.city}`} mark={<Face name={p.name} photo={p.photo} size={42} tip={false} />} onClose={onClose} actions={<Tag tone={TONE[p.tone][0]}>{TONE[p.tone][1]}</Tag>}
      foot={off ? <><Segmented size="sm" label="İzin türü" options={KINDS} value={kind} onChange={setKind} /><span className="ty-gap" /><Button kind="ghost" onClick={() => setOff(null)}>Vazgeç</Button><Button kind="ink" onClick={add}>Ekle</Button></>
        : <><Button icon={AirplaneTakeOff01Icon} onClick={start}>İzin ekle</Button><span className="ty-gap" />{!here && <Button kind="ghost" icon={FlowConnectionIcon} onClick={show}>Tezgâhta göster</Button>}</>}>
      <div className="pp-when">
        <div><Num className="ty-mid" v={P.occupancy(0, NEAR - 1, [id])} kind="pct" still={!!off} /><small>dolu</small></div>
        <div><Num className="ty-mid" v={P.room(id, 0, NEAR - 1).avg * 0.4} unit="sa" digits={0} still={!!off} /><small>haftada boş</small></div>
        {peak && <div data-bad=""><Num className="ty-mid" v={peak.peak} kind="pct" still={!!off} /><small>{when(peak.peakW * 7)}</small></div>}
      </div>
      <Strip id={id} D={P} leave={off} onLeave={setOff} />
      {off && <div className="pp-hint"><span><b>{when(off[0])} – {when(off[1])}</b> · {workOf(off[0], off[1])} iş günü</span>{cost && <span className="pp-cost">{cost.days > 0 ? <>{PROJECT.get(cost.pr).name} <Delta v={cost.days} kind="num" digits={0} unit="gün" good={false} /></> : <Tag tone="good">Gecikme yok</Tag>}</span>}</div>}
      {fix && <div className="pp-hint"><span>{PROJECT.get(move.pr).name}, {move.to !== id ? `${first(move.to)} devralabilir` : `${Math.abs(move.by)} hafta kayabilir`}</span><Button kind="light" size="sm" onClick={() => actions.applyBalance(fix)}>{fix.after ? "Hafiflet" : "Dengele"}</Button></div>}
      {p.projects.length > 0 && (
        <Part title="Projeler" side={<span>{num(p.projects.reduce((s, x) => s + x.hours, 0))} saat</span>}>
          <div className="pp-plist">{p.projects.map((x) => <button key={x.pr} type="button" onClick={() => openProject(x.pr)}><Swatch id={x.pr} size={30} cell={1.5} /><span>{PROJECT.get(x.pr).name}</span><i data-tip={`${when(Math.max(TODAY_D, x.w0 * 7))} – ${when(x.w1 * 7 + 4)}`}><u style={{ left: `${Math.min(92, (Math.max(0, x.w0) / 39) * 100)}%`, right: `${Math.max(0, 100 - ((x.w1 + 1) / 39) * 100)}%`, background: yarn(x.pr) }} /></i><b>%{x.pct}</b></button>)}</div>
        </Part>
      )}
      <Part title="Beceriler"><div className="pp-skills">{Object.entries(p.skills).sort((a, b) => b[1] - a[1]).map(([k, n]) => <button key={k} type="button" data-tip="Aynı beceri" onClick={() => { scene.set((s) => ({ ...s, find: SKILLS[k] })); go("ekip") }}>{SKILLS[k]}<i data-n={n}><u /><u /><u /></i></button>)}</div></Part>
      {p.leaves.length > 0 && <Part title="İzinler"><div className="pp-leaves">{p.leaves.map((l) => <div key={l.id}><span>{when(l.d0)} – {when(l.d1)}</span><small>{l.kind}</small><Button kind="ghost" size="sm" icon={Cancel01Icon} tip="İzni sil" onClick={() => actions.dropLeave(l.id)} /></div>)}</div></Part>}
      {p.tasks.length > 0 && <Part title="İşler" side={<span>{p.tasks.length}</span>}><div className="pp-tasks">{p.tasks.slice(0, 4).map((t) => <button key={t.id} type="button" role="checkbox" aria-checked={false} data-late={t.d < TODAY_D || undefined} onClick={() => actions.toggleTask(t.id)} data-tip={PROJECT.get(t.pr).name}><i /><span>{t.name}</span><small>{when(t.d)}</small></button>)}</div></Part>}
    </Lens>
  )
}
