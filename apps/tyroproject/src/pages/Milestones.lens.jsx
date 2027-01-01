// Taş merceği: söz ne kadar sağlam, neden kaydı, kimi bekliyor. Önce çizim, en altta tek eylem.
import { useId, useMemo, useState } from "react"
import ArrowDownLeft01Icon from "@hugeicons/core-free-icons/ArrowDownLeft01Icon"
import ArrowUpRight01Icon from "@hugeicons/core-free-icons/ArrowUpRight01Icon"
import Tick02Icon from "@hugeicons/core-free-icons/Tick02Icon"
import { Button, Faces, Icon, Lens, Num, Segmented, useSize } from "@tyro/ui"
import { MEMBER, PROJECT, actions, openProject, openStone, usePlan, when, yarn } from "../state/index.js"
import { pebble } from "./Milestones.flow.js"

const outline = (id) => { const q = pebble(id).pts, n = q.length, m = (i) => [(q[i % n][0] + q[(i + 1) % n][0]) / 2, (q[i % n][1] + q[(i + 1) % n][1]) / 2]; let d = `M${m(0).join(" ")}`; for (let i = 1; i <= n; i++) d += `Q${q[i % n].join(" ")} ${m(i).join(" ")}`; return `${d}Z` }
/** Projenin renginde küçük çakıl (nehirdekiyle aynı biçim) */
export function Pebble({ id, pr, size = 30, off }) {
  const u = `pz${useId().replace(/[^a-z0-9]/gi, "")}`, c = off ? "var(--ty-ink-3)" : yarn(pr)
  return (
    <svg width={size} height={size} viewBox="-1.3 -1.25 2.6 2.6" style={{ overflow: "visible", flex: "none" }} aria-hidden="true">
      <defs><radialGradient id={u} cx=".3" cy=".24" r=".9"><stop offset="0" style={{ stopColor: `color-mix(in oklab, ${c} 50%, white)` }} /><stop offset=".45" style={{ stopColor: c }} /><stop offset="1" style={{ stopColor: `color-mix(in oklab, ${c} 56%, black)` }} /></radialGradient></defs>
      <path d={outline(id)} fill={`url(#${u})`} style={{ filter: "drop-shadow(.08px .2px .16px rgb(15 12 40 / .38))" }} /><ellipse cx="-.34" cy="-.42" rx=".27" ry=".13" transform="rotate(-34 -.34 -.42)" fill="#fff" opacity=".6" />
    </svg>
  )
}

/** 240 deneme, her biri bir nokta. Sözün sağında kalanlar ışıklı: o denemelerde yetişmiyor */
function Tries({ runs, t, aim }) {
  const [ref, { w }] = useSize(), H = 148, base = H - 30
  const G = useMemo(() => {
    const a = Math.min(t.d, aim, runs[Math.floor(runs.length * 0.01)]) - 3, b = Math.max(t.d, aim, runs[Math.floor(runs.length * 0.985)]) + 3, step = Math.max(1, Math.ceil((b - a) / 46)), bins = new Map()
    for (const d of runs) if (d <= b) { const k = Math.floor((d - a) / step); bins.set(k, [...(bins.get(k) ?? []), d]) }
    return { a, b, step, bins, top: Math.max(...[...bins.values()].map((x) => x.length)) }
  }, [runs, t.d, aim])
  const x = (d) => 8 + ((d - G.a) / (G.b - G.a)) * (w - 16), dy = Math.min(5.2, (base - 26) / G.top), cw = (G.step / (G.b - G.a)) * (w - 16), cols = Math.max(1, Math.min(3, Math.floor(cw / 5)))
  const dy2 = Math.min(5.2, ((base - 26) / G.top) * cols), r = Math.min(2.1, dy2 * 0.42)
  return (
    <div ref={ref} style={{ height: H }}>
      {w > 0 && (
        <svg width={w} height={H} className="pz-tries" role="img" aria-label="Olası bitiş günleri">
          <rect x={x(aim)} y={8} width={Math.max(0, w - x(aim))} height={base - 8} fill="var(--ty-light)" opacity=".05" />
          {[...G.bins].flatMap(([k, list]) => list.map((d, i) => <circle key={`${k}-${i}`} cx={x(G.a + (k + 0.5) * G.step) + ((i % cols) - (cols - 1) / 2) * 4.6} cy={base - 5 - Math.floor(i / cols) * (cols > 1 ? dy2 : dy)} r={r} fill={d > aim ? "var(--ty-light)" : "var(--ty-ink-3)"} opacity={d > aim ? 0.95 : 0.55} />))}
          <path d={`M8 ${base}H${w - 8}`} stroke="var(--ty-line-2)" />
          <path className="pz-aim" d={`M0 6V${base}`} style={{ transform: `translateX(${x(aim)}px)` }} stroke="var(--ty-light-ink)" strokeWidth="1.5" />
          <g transform={`translate(${x(t.d)} ${base})`}><path d={outline(t.id)} transform="scale(7)" fill={yarn(t.pr)} stroke="var(--ty-paper)" strokeWidth=".25" /></g>
          <text x={x(t.d)} y={H - 6} textAnchor="middle" className="pz-x">{when(t.d)}</text>
          {Math.abs(x(aim) - x(t.d)) > 44 && <text x={x(aim)} y={H - 6} textAnchor="middle" className="pz-x" data-on="">{when(aim)}</text>}
        </svg>
      )}
    </div>
  )
}
/** Kayma merdiveni: her söz bir basamak, soldan sağa */
function Slips({ t }) {
  const lo = Math.min(...t.trail.map((x) => x.d)), hi = Math.max(...t.trail.map((x) => x.d)), row = 34, W = 118, x = (d) => 8 + ((d - lo) / (hi - lo || 1)) * (W - 20), y = (i) => 14 + i * row, H = t.trail.length * row - 6
  return (
    <div className="pz-slips">
      <svg width={W} height={H} aria-hidden="true">
        {t.trail.slice(1).map((s, i) => <path key={i} d={`M${x(t.trail[i].d)} ${y(i)}H${x(s.d)}V${y(i + 1)}`} fill="none" stroke="var(--ty-line-2)" strokeWidth="7" strokeLinejoin="round" strokeLinecap="round" />)}
        {t.trail.map((s, i) => { const last = i === t.trail.length - 1; return <g key={i} transform={`translate(${x(s.d)} ${y(i)}) scale(${last ? 7.5 : 6.5})`}><path d={outline(t.id)} fill={last ? yarn(t.pr) : "var(--ty-paper)"} stroke={last ? "none" : "var(--ty-ink-4)"} strokeWidth=".16" /></g> })}
      </svg>
      <ol>{t.trail.map((s, i) => <li key={i} style={{ height: row }}><b>{when(s.d)}</b><span className="ty-cut" data-tip={s.why ?? undefined}>{s.why ?? "İlk söz"}</span></li>)}</ol>
    </div>
  )
}
const Bond = ({ D, b, dir }) => {
  const o = D.stone(b.id)
  return <button type="button" className="pz-bond" onClick={() => openStone(b.id)}><Icon of={dir < 0 ? ArrowDownLeft01Icon : ArrowUpRight01Icon} size={14} /><Pebble id={o.id} pr={o.pr} size={20} off={o.done} /><span className="ty-cut">{o.name}</span><small data-tone={b.room < 0 ? "bad" : b.room < 7 ? "warn" : undefined} data-tip={dir < 0 ? "Beklediği taş" : "Bekleyen taş"}>{o.done ? "bitti" : b.room < 0 ? `${-b.room} gün çakışıyor` : `${b.room} gün pay`}</small></button>
}

export function StoneLens({ id, onClose }) {
  const D = usePlan(), t = D.stone(id), P = PROJECT.get(t.pr), [q, setQ] = useState(80)
  const runs = t.done ? null : D.sim().get(id), at = (p) => (runs ? Math.round(runs[Math.min(runs.length - 1, Math.floor((runs.length * p) / 100))]) : t.d), aim = at(q)
  const crew = [...new Set(D.segsIn(t.pr).filter((x) => x.k === t.k && x.p).map((x) => x.p))].map((p) => MEMBER.get(p)), tasks = D.project(t.pr).tasks.filter((x) => x.k === t.k)
  const hold = 100 - Math.round(t.late * 100)
  return (
    <Lens open id={id} title={t.name} sub={P.name} mark={<Pebble id={id} pr={t.pr} off={t.done} size={34} />} onClose={onClose}
      foot={<>{!t.done && <Button kind="ink" disabled={aim === t.d} onClick={() => actions.moveStone(id, aim, "Tahmine göre")}>{aim === t.d ? "Söz yerinde" : `Tarih ${when(aim)}`}</Button>}<span className="ty-gap" /><Button onClick={() => openProject(t.pr)}>Projeyi aç</Button></>}>
      {runs ? (
        <section className="pz-sec">
          <div className="pz-odds"><Num className="ty-mid" v={hold / 100} kind="pct" /><span>{when(t.d)} sözü tutar</span><span className="ty-gap" /><Segmented size="sm" label="Güven" value={q} onChange={setQ} options={[50, 80, 90].map((v) => ({ id: v, label: `%${v}`, tip: when(at(v)) }))} /></div>
          <Tries runs={runs} t={t} aim={aim} />
        </section>
      ) : <section className="pz-odds"><Icon of={Tick02Icon} size={20} /><Num className="ty-mid" v={t.slipDays} unit={t.slipDays ? "gün geç" : "gün kayma"} /><span>{when(t.d)}</span></section>}
      {t.slips > 0 && <section className="pz-sec"><Slips t={t} /></section>}
      {(t.before.length > 0 || t.after.length > 0) && <section className="pz-sec">{t.before.map((b) => <Bond key={b.id} D={D} b={b} dir={-1} />)}{t.after.map((b) => <Bond key={b.id} D={D} b={b} dir={1} />)}</section>}
      <section className="pz-sec">
        <Faces people={crew} max={7} />
        {tasks.map((x) => <button key={x.id} type="button" role="checkbox" aria-checked={x.done} className="pz-task" onClick={() => actions.toggleTask(x.id)}><i>{x.done && <Icon of={Tick02Icon} size={12} />}</i><span className="ty-cut">{x.name}</span><small data-tone={x.late ? "bad" : undefined}>{when(x.d)}</small></button>)}
      </section>
    </Lens>
  )
}
