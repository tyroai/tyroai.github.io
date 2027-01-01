// Tasarım rafı: on imza, yuvada duran kâğıt şeritler. Dokun ya da yukarı çekip pencereye bırak.
import { memo, useMemo } from "react"
import { SIGNATURES } from "../signatures/index.js"
import { LiveSignature } from "../desk/Live.jsx"

/** Şeritte görünen kesit: tasarımı ele veren yer (0 sol, 1 sağ) */
const FOCUS = { cizgi: 0.34, kunye: 0.5, karekod: 1 }
const Slip = memo(function Slip({ me, s, on, stop, k, onPick }) {
  const i = useMemo(() => ({ ...me, signature: s.id, hidden: me.hidden.includes("banner") ? me.hidden : [...me.hidden, "banner"] }), [me, s.id])
  const down = (e) => {
    if (e.button || e.pointerType === "touch") return
    const el = e.currentTarget, y0 = e.clientY, x0 = e.clientX; let far = false
    const move = (x) => { const dx = x.clientX - x0, dy = x.clientY - y0; if (!far && Math.hypot(dx, dy) < 6) return; if (!far) { far = true; el.dataset.held = "" } el.style.transform = `translate(${dx}px,${dy}px) rotate(${Math.max(-7, Math.min(7, dx * 0.03))}deg) scale(1.08)` }
    const up = (x) => {
      el.removeEventListener("pointermove", move); el.removeEventListener("pointerup", up); el.removeEventListener("pointercancel", up)
      if (!far) return
      const hit = x.type === "pointerup" && y0 - x.clientY > 90
      if (x.type === "pointerup") el.addEventListener("click", (c) => { c.stopPropagation(); c.preventDefault() }, { once: true, capture: true }); setTimeout(() => { delete el.dataset.held; el.style.transform = "" }, 0)
      if (hit) onPick(s.id)
    }
    el.setPointerCapture(e.pointerId) // hızlı el ilk harekette şeridin dışına çıkar
    el.addEventListener("pointermove", move); el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up)
  }
  return <button type="button" role="radio" aria-checked={on} tabIndex={stop ? 0 : -1} aria-label={s.label} data-tip={s.label} className="sgi-slip" style={{ "--r": `${[-1.4, 0.8, -0.5, 1.5, -1.1, 0.4, 1.2, -0.8, 1, -0.6][k % 10]}deg`, "--k": k }} onPointerDown={down} onDragStart={(e) => e.preventDefault()} onClick={() => onPick(s.id)}><span><i style={{ marginLeft: `${-(FOCUS[s.id] ?? 0) * 88}%` }}><LiveSignature identity={i} /></i></span></button>
})
export const Rack = memo(function Rack({ me, now, onPick }) {
  const keys = (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key], l = [...e.currentTarget.querySelectorAll(".sgi-slip")], i = l.indexOf(document.activeElement); if (d && i >= 0) { e.preventDefault(); l[(i + d + l.length) % l.length].focus() } }
  return <div className="sgi-rack" role="radiogroup" aria-label="Tasarımlar" data-light="tasarimlar" onKeyDown={keys}><div>{SIGNATURES.map((s, k) => <Slip key={s.id} {...{ me, s, k, onPick }} on={now === s.id} stop={now === s.id || (k === 0 && !SIGNATURES.some((x) => x.id === now))} />)}</div></div>
})
