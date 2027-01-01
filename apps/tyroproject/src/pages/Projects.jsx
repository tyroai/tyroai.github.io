// Projeler: zamanın aşağı aktığı bir duvar. Her proje bugüne kadar dokunmuş bir kilim; altındaki boş ipliklerin uçları bitiş tahmininin denemeleri.
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { Dock, Hero, Num, Orb, Segmented, Stage, isCalm, month, usePhone, useSize, useTheme } from "@tyro/ui"
import { AREAS, MONTHS, NOW, openProject, usePlan, view, when } from "../state/index.js"
import { Kilim } from "../motif/Kilim.jsx"
import { layout } from "../motif/layout.js"
import { weekAt } from "../motif/measure.js"
import "./Projects.css"

const SORT = [{ id: "tarih", label: "Tarih" }, { id: "risk", label: "Risk" }, { id: "butce", label: "Bütçe" }]
const LENS = 424
/** Etiketteki tek değer: seçili sıranın ölçüsü, yalnız dikkat isteyende */
const NOTE = {
  tarih: (p) => p.finish.late > 0.5 && { text: when(p.finish.p80), tone: "warn" },
  risk: (p) => p.tone !== "good" && { text: `%${Math.round(p.risk.v * 100)}`, tone: p.tone },
  butce: (p) => p.budget.ratio > 0.92 && { text: `%${Math.round(p.budget.ratio * 100)}`, tone: p.budget.bust ? "bad" : null },
}

export default function Projects({ pick }) {
  const D = usePlan(), t = D.totals(), sort = view.use((v) => v.sort), phone = usePhone(), [theme] = useTheme()
  const [ref, { w: W, h: H }] = useSize(), [hover, setHover] = useState(null), [area, setArea] = useState(null), [late, setLate] = useState(false), first = useRef(true)
  const slim = !phone && W > 0 && W < 800, left = slim ? 118 : 202 // dar duvar (dikey tablet, yan telefon): eksen rakamın altına çekilir, kilimler açılır
  const L = useMemo(() => {
    if (!W) return null
    const box = phone ? { along: W, head: 18, foot: 14, left: 34, right: 0, across: 0, phone } : { along: H, head: 66, foot: 84, left, right: 34, across: W - left - 40, squeeze: pick ? W - LENS - left : null }
    return layout(D, sort, box)
  }, [D, sort, W, H, phone, pick, left])
  useEffect(() => { if (L) { const id = setTimeout(() => { first.current = false }, 1800); return () => clearTimeout(id) } return undefined }, [!!L]) // eslint-disable-line
  const order = useMemo(() => L && [...L.items].sort((a, b) => a.x - b.x || a.m.a - b.m.a), [L])
  const onStep = useCallback((id, d) => { const i = order.findIndex((x) => x.m.p.id === id), n = order[(i + d + order.length) % order.length]; ref.current.querySelector(`[data-id="${n.m.p.id}"]`)?.focus() }, [order]) // eslint-disable-line
  const lit = (p) => (!area || p.area === area) && (!late || (p.state !== "bitti" && p.finish.late > 0.5))
  const veil = !!(pick || area || late), seen = hover ?? pick, eye = seen && D.project(seen), at = L?.pos(NOW), vow = L && eye && !phone ? L.pos(weekAt(eye.end)) : null
  const months = useMemo(() => (L ? MONTHS.filter((m) => m.w > L.span.from + 0.5 && m.w < L.span.to - 0.5) : []), [L])
  return (
    <Stage ref={ref} className="pp-wall" data-phone={phone || undefined} data-slim={slim || undefined} style={phone && L ? { height: L.size + 300 } : undefined}>
      {L && (
        <>
          <div className="pp-now" style={phone ? { left: at } : { top: at }} />
          <div className="pp-axis" aria-hidden="true">
            {months.map((m) => { const y = L.pos(m.w), jan = m.date.getMonth() === 0; return <span key={+m.date} data-year={jan || undefined} data-near={Math.abs(y - at) < 16 || (slim && y < 128) || (vow != null && Math.abs(y - vow) < 16) || undefined} style={phone ? { left: y } : { top: y }}>{jan ? m.date.getFullYear() : phone && m.date.getMonth() % 2 ? "" : month(m.date)}</span> })}
            {eye && eye.state !== "bitti" && !phone && <i className="pp-window" style={{ top: L.pos(weekAt(eye.finish.p50)), height: Math.max(3, L.pos(weekAt(eye.finish.p90)) - L.pos(weekAt(eye.finish.p50))) }} />}
            {vow != null && <b style={{ top: vow }}>{when(eye.end)}</b>}
          </div>
          <span className="pp-orb" style={phone ? { left: at } : { top: at }} data-tip={`Bugün ${when(NOW * 7)}`}><Orb size={phone ? 22 : 30} shadow look={phone ? { x: 0.6, y: 0.4 } : { x: 0.7, y: 0.6 }} /></span>
          <div className="pp-rail" role="group" aria-label="Projeler">
            <span className="pp-veil" data-on={veil || undefined} />
            {L.items.map((it, i) => {
              const p = it.m.p, front = seen === p.id, quiet = pick && !front && pick !== p.id
              return <Kilim key={p.id} it={it} pos={L.pos} wk={L.wk} size={phone ? W : H} theme={theme} flip={phone} dim={veil && (!lit(p) || !!quiet)} front={front} tag={quiet && !phone ? null : p.name} note={quiet || p.state === "bitti" ? null : NOTE[sort](p) || null} onOpen={openProject} onHover={setHover} onStep={onStep} enter={first.current && !isCalm() ? i * 20 : null} />
            })}
          </div>
        </>
      )}
      <Hero sub={phone ? null : "geç kalabilir"}><button type="button" className="pp-late" aria-pressed={late} disabled={!t.late} data-tip={late ? "Hepsini göster" : "Yalnız bunlar"} onClick={() => setLate((v) => !v)}><Num className="ty-big" v={t.late} unit={phone ? "geç kalabilir" : undefined} /></button></Hero>
      <Dock>
        <Segmented size="sm" label="Sırala" options={SORT} value={sort} onChange={(s) => view.set({ sort: s })} />
        <hr />
        {AREAS.map((a) => <button key={a.id} type="button" className="pp-yarn" aria-pressed={area === a.id} aria-label={a.name} data-tip={a.name} style={{ "--yarn": `var(${a.color})` }} onClick={() => setArea((v) => (v === a.id ? null : a.id))}><i /></button>)}
      </Dock>
    </Stage>
  )
}
