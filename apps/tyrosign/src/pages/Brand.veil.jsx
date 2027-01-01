import { memo, useEffect, useRef, useState } from "react"
import { isCalm, Orb } from "@tyro/ui"
import { CardFace, Surface } from "../cards/index.jsx"
import { SignatureView } from "../signatures/View.jsx"

/** Bir kimliğin masaya serilmiş hâli: kart önü ve arkası, yaka, mektupta imza */
const Laid = memo(function Laid({ identity: i }) {
  return <>
    <CardFace identity={i} side="back" className="sgb-obj sgb-back" />
    <CardFace identity={i} side="front" className="sgb-obj sgb-front" />
    <div className="sgb-obj sgb-sheet"><SignatureView identity={i} /></div>
    <Surface identity={i} surface="cover" className="sgb-obj sgb-cover" />
    <Surface identity={i} surface="badge" className="sgb-obj sgb-badge" />
  </>
})
/** Eski/yeni perdesi: küreyi çek, solda o mühürdeki hâl, sağda şimdiki. now, was: kimlik · labels: [eski, yeni] */
export function Veil({ now, was, labels }) {
  const box = useRef(null), at = useRef(0.94), [v, setV] = useState(94), held = useRef(false)
  const put = (x) => { at.current = Math.min(1, Math.max(0, x)); box.current?.style.setProperty("--at", `${at.current * 100}%`) }
  useEffect(() => { put(isCalm() ? 0.42 : 0.94); const t = setTimeout(() => { box.current?.setAttribute("data-slow", ""); put(0.42); setV(42); setTimeout(() => box.current?.removeAttribute("data-slow"), 1300) }, 420); return () => clearTimeout(t) }, [])
  const to = (e) => { const r = box.current.getBoundingClientRect(); put((e.clientX - r.left) / r.width) }
  const down = (e) => { held.current = true; box.current.removeAttribute("data-slow"); e.currentTarget.setPointerCapture(e.pointerId); to(e) }
  const up = () => { if (held.current) { held.current = false; setV(Math.round(at.current * 100)) } }
  const key = (e) => { const s = { ArrowRight: 5, ArrowUp: 5, ArrowLeft: -5, ArrowDown: -5, Home: -100, End: 100 }[e.key]; if (!s) return; e.preventDefault(); const n = Math.min(100, Math.max(0, v + s)); setV(n); put(n / 100) }
  return (
    <div ref={box} className="sgb-veil" data-light="perde">
      <div className="sgb-layer" data-side="now"><Laid identity={now} /></div>
      <div className="sgb-layer" data-side="was" aria-hidden="true" inert><Laid identity={was} /></div>
      <div className="sgb-line" role="slider" tabIndex={0} aria-label="Eski ve yeni" aria-valuemin={0} aria-valuemax={100} aria-valuenow={v} onPointerDown={down} onPointerMove={(e) => held.current && to(e)} onPointerUp={up} onPointerCancel={up} onKeyDown={key}>
        <span className="sgb-was">{labels[0]}</span><span className="sgb-now">{labels[1]}</span><Orb size={30} follow={false} shadow />
      </div>
    </div>
  )
}
