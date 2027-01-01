// Kararlar: küre her karara ışık tutar. Uygulanınca düğüm çözülür, ışık durulur; her biri ayrı ayrı geri alınır.
import { useId, useMemo } from "react"
import { Button, createStore, useSpring } from "@tyro/ui"
import { actions, plan, signals } from "../state/index.js"

/** Bu oturumda gösterilen kararlar: uygulanan karar listeden düşmez, çözülmüş hâliyle kalır */
const desk = createStore({ list: [], undo: {} })
export function useDecisions() {
  const s = plan.use(), { list, undo } = desk.use(), fresh = signals(s).filter((x) => x.fix)
  return useMemo(() => {
    const kept = list.filter((x) => undo[x.id] && !fresh.some((f) => f.id === x.id)), on = new Set(kept.map((x) => x.id)) // ⌘Z ya da sıfırlama sorunu geri getirdiyse karar yeniden bekler
    const all = [...kept, ...fresh.filter((x) => !kept.some((k) => k.id === x.id))]
    const order = ["sikisan", "kopan", "kapasite", "kayan"]
    return { all: all.sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind)).slice(0, 5), undo: Object.fromEntries(Object.entries(undo).filter(([id]) => on.has(id))), waiting: all.filter((x) => !on.has(x.id)).length }
  }, [s, list, undo]) // eslint-disable-line
}
export const applyOne = (x) => { const back = actions.applyFix(x.fix); if (back) desk.set((d) => ({ list: [...d.list.filter((y) => y.id !== x.id), x], undo: { ...d.undo, [x.id]: back } })) }
export const revertOne = (x) => { desk.get().undo[x.id]?.(); desk.set((d) => ({ list: d.list.filter((y) => y.id !== x.id), undo: { ...d.undo, [x.id]: undefined } })) }

export const decideOrb = (w, h) => (w < 620 ? { x: w / 2, y: h * 0.2, s: 84 } : { x: w * 0.17, y: h * 0.52, s: 168 })
const lanes = (n, h, tight) => { const top = tight ? h * 0.32 : h * 0.25, bot = h - (tight ? 160 : 150), gap = (bot - top) / Math.max(1, n); return (i) => top + gap * (i + 0.5) }

/** Düğümün resmi: şişen ip, kopan ip, sahipsiz ip, kayan taş. t: 0 sorun, 1 çözüldü */
function Knot({ kind, on }) {
  const t = Math.min(1, Math.max(0, useSpring(on ? 1 : 0, { stiffness: 90, damping: 15 }))), id = useId().replace(/[^a-z0-9]/gi, ""), tone = `color-mix(in oklab, var(--ty-light) ${Math.round(t * 100)}%, var(--ty-bad))`, rows = [-2, -1, 0, 1, 2], e = 1 - t
  const body = {
    sikisan: rows.map((k) => <path key={k} d={`M0 ${32 + k * 4}C36 ${32 + k * 4} 40 ${32 + k * (4 + 7 * e)} 66 ${32 + k * (4 + 7 * e)}S96 ${32 + k * 4} 132 ${32 + k * 4}`} />),
    kopan: rows.map((k) => <g key={k}><path d={`M0 ${32 + k * 4}H${40 + e * 6 + (k % 2) * 6 * e}q${8 * e + 26 * t} 0 ${12 * e + 26 * t} ${k * 5 * e + 3 * e}`} /><path d={`M132 ${32 + k * 4}H${92 - e * 6 + ((k + 1) % 2) * 6 * e}q${-8 * e - 26 * t} 0 ${-12 * e - 28 * t} ${k * 5 * e - 3 * e}`} /></g>),
    kapasite: rows.map((k) => <path key={k} d={`M0 ${32 + k * 4}H132`} strokeDasharray={`${4 + 128 * t} ${7 * e}`} />),
  }[kind]
  return (
    <svg className="pz-knot" viewBox="0 0 132 64" aria-hidden="true">
      <defs><radialGradient id={id} cx=".32" cy=".26" r=".9"><stop offset="0" stopColor="#fff" stopOpacity=".75" /><stop offset=".4" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".45" /></radialGradient></defs>
      {body ? <g fill="none" stroke={tone} strokeWidth="2.6" strokeLinecap="round">{body}</g> : <><path d={`M14 32H${88}`} stroke="var(--ty-line-2)" strokeWidth="14" strokeLinecap="round" opacity={0.4 + e * 0.6} /><circle cx="14" cy="32" r="7" fill="var(--ty-paper)" stroke="var(--ty-line-2)" /><circle cx={88 + 22 * t} cy="32" r="12" fill={tone} /><circle cx={88 + 22 * t} cy="32" r="12" fill={`url(#${id})`} />{[0, 1, 2, 3, 4].map((k) => <circle key={k} cx={106 + k * 6} cy={32 + ((k * 7) % 11) - 5} r="1.6" fill={tone} opacity={e} />)}</>}
    </svg>
  )
}
export function Decisions({ w, h, still }) {
  const { all, undo, waiting } = useDecisions(), tight = w < 620, slim = !tight && w < 860, o = decideOrb(w, h), y = lanes(all.length, h, tight), left = tight ? 20 : w * (slim ? 0.33 : 0.38), id = useId().replace(/[^a-z0-9]/gi, ""), knot = tight ? 76 : slim ? 92 : Math.min(184, Math.max(120, w * 0.13)), cx = left + knot / 2, e = tight ? 24 : Math.min(54, (h * 0.11))
  return (
    <>
      <svg className="pz-beams" width={w} height={h} aria-hidden="true">
        <defs>
          <radialGradient id={id} gradientUnits="userSpaceOnUse" cx={o.x} cy={o.y} r={tight ? h * 0.62 : Math.hypot(cx - o.x, y(0) - o.y) * 1.02}><stop offset=".1" stopOpacity=".9" /><stop offset=".5" stopOpacity=".4" /><stop offset=".94" stopOpacity="0" /></radialGradient>
          <radialGradient id={`${id}p`}><stop offset="0" stopOpacity=".95" /><stop offset=".5" stopOpacity=".5" /><stop offset="1" stopOpacity="0" /></radialGradient>
          <filter id={`${id}f`} x="-10%" y="-20%" width="120%" height="140%"><feGaussianBlur stdDeviation="5" /></filter>
        </defs>
        {/* Işık küreden düğüme iner: konuyu aydınlatır, yazıyı değil */}
        {all.map((x, i) => <g key={x.id} className="pz-beam" data-done={undo[x.id] ? "" : undefined}>
          <path d={tight ? `M${o.x} ${o.y}L${cx - 20} ${y(i) - e}L${cx - 20} ${y(i) + e}Z` : `M${o.x} ${o.y}L${cx} ${y(i) - e}L${cx} ${y(i) + e}Z`} fill={`url(#${id})`} filter={`url(#${id}f)`} opacity={tight ? 0.6 : 1} />
          <ellipse cx={cx} cy={y(i)} rx={knot * 0.86} ry={e * 1.25} fill={`url(#${id}p)`} />
        </g>)}
      </svg>
      {all.map((x, i) => (
        <div key={x.id} className="pz-call" data-done={undo[x.id] ? "" : undefined} style={{ left, right: tight ? 16 : slim ? 28 : Math.max(40, w * 0.07), top: y(i), "--knot": `${knot}px` }}>
          <Knot kind={x.kind} on={!!undo[x.id]} />
          <p data-tip={x.text}>{undo[x.id] ? <b>{x.fix.done}</b> : <><b>{x.brief[0]}</b><span>{x.brief[1]}</span></>}</p>
          {!still && (undo[x.id] ? <Button kind="ghost" onClick={() => revertOne(x)}>Geri al</Button> : <Button kind="light" onClick={() => applyOne(x)}>{x.fix.label}</Button>)}
          {still && !undo[x.id] && <strong>{x.fix.label}</strong>}
        </div>
      ))}
      {!still && waiting > 1 && <div className="pz-allcalls" style={{ right: tight ? 16 : slim ? 28 : Math.max(40, w * 0.07) }}><Button kind="ink" onClick={() => { for (const x of all) if (!undo[x.id]) applyOne(x) }}>Hepsini uygula</Button></div>}
    </>
  )
}
