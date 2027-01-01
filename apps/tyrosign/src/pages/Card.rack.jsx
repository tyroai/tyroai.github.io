// Kartvizitlik: altı tasarım camın ardında ayakta durur, seçili olan yukarıda. Yanında kâğıt numunesi.
import { useMemo, useRef, useState } from "react"
import ArrowDown01Icon from "@hugeicons/core-free-icons/ArrowDown01Icon"
import { Icon, Pop } from "@tyro/ui"
import { Mark } from "../brand/index.js"
import { mix, pal } from "../brand/index.js"
import { CardFace, CARDS, PAPERS } from "../cards/index.jsx"

/** Ok tuşlarıyla gezilen seçim grubu */
export const roving = (list, at, pick) => (e) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return; e.preventDefault(); e.stopPropagation(); const n = (list.indexOf(at) + d + list.length) % list.length; pick(list[n]); e.currentTarget.querySelectorAll('[role="radio"]')[n]?.focus() }

export function Rack({ me, onPick }) {
  const faces = useMemo(() => CARDS.map((c) => ({ ...c, who: { ...me, card: c.id } })), [me])
  return (
    <div className="sgk-rack" role="radiogroup" aria-label="Kart tasarımı" data-light="kart-rafi" onKeyDown={roving(CARDS.map((c) => c.id), me.card, onPick)}>
      {faces.map((c) => <button key={c.id} type="button" role="radio" aria-checked={me.card === c.id} aria-label={c.label} data-tip={c.label} tabIndex={me.card === c.id ? 0 : -1} className="sgk-slot" onClick={() => onPick(c.id)}><CardFace identity={c.who} label={c.label} /></button>)}
    </div>
  )
}
/** Numune: aynı işaret üç ayrı baskıyla */
function Swatch({ me, paper }) {
  const p = pal(me.palette), id = `sgk-${paper}`
  return (
    <span className="sgk-chip" data-paper={paper} style={{ "--p": mix(p.ground, "#ffffff", 0.35), "--a": p.accent, "--hi": mix(p.accent, "#fff3e4", 0.75), "--lo": mix(p.accent, "#1a0d08", 0.35), "--edge": paper === "kabartma" ? `linear-gradient(${p.ground} 33%, ${p.accent} 33% 66%, ${p.ground} 66%)` : p.accent }}>
      {paper === "yaldiz"
        ? <svg viewBox="0 0 64 64" width="22" height="22" aria-hidden="true"><defs><linearGradient id={id} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="var(--lo)" /><stop offset=".38" stopColor="var(--a)" /><stop offset=".52" stopColor="var(--hi)" /><stop offset=".64" stopColor="var(--a)" /><stop offset="1" stopColor="var(--lo)" /></linearGradient><mask id={`${id}-m`}><g style={{ color: "#fff" }}><Mark company={me.companyId} size={64} color="#fff" /></g></mask></defs><rect width="64" height="64" fill={`url(#${id})`} mask={`url(#${id}-m)`} /></svg>
        : <Mark company={me.companyId} size={22} color={paper === "mat" ? p.accent : "var(--p)"} />}
    </span>
  )
}
/** Kâğıt: bugünkü numune düğmede durur, üçü açılırda adıyla yan yana */
export function Papers({ me, onPick }) {
  const ref = useRef(null), [open, set] = useState(false)
  return <>
    <button ref={ref} type="button" className="sgk-paper" aria-label={`Kâğıt, ${PAPERS.find((p) => p.id === me.paper)?.label}`} aria-expanded={open} data-tip="Kâğıt ve baskı" onClick={() => set((v) => !v)}><Swatch me={me} paper={me.paper} /><Icon of={ArrowDown01Icon} size={14} /></button>
    <Pop anchor={ref} open={open} onClose={() => set(false)} side="top" align="center" pad label="Kâğıt"><div className="sgk-papers" role="radiogroup" aria-label="Kâğıt" onKeyDown={roving(PAPERS.map((p) => p.id), me.paper, onPick)}>{PAPERS.map((p) => <button key={p.id} type="button" role="radio" aria-checked={me.paper === p.id} aria-label={p.label} tabIndex={me.paper === p.id ? 0 : -1} onClick={() => onPick(p.id)}><Swatch me={me} paper={p.id} />{p.label}</button>)}</div></Pop>
  </>
}
