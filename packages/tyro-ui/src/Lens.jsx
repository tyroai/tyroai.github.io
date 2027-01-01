import { useEffect, useRef } from "react"
import { createPortal } from "react-dom"
import Cancel01Icon from "@hugeicons/core-free-icons/Cancel01Icon"
import { Button } from "./controls.jsx"
import { floatApp, usePhone } from "./lib/hooks.js"
import { byKey, useBack } from "./lib/keys.js"
import { tx } from "./lib/format.js"

/**
 * Mercek: tıklanan şeyin ayrıntısı, sahne canlı kalırken sağdan. Mobilde alttan yaprak (tutamaktan çekince kapanır).
 * Nereye yazılırsa yazılsın kâğıdın sağına (telefonda ekranın altına) yerleşir. `id` değişince içerik en başa döner.
 * Enter ya da boşlukla açıldıysa odak merceğe geçer; klavyeyle kapanınca açan öğeye döner.
 */
export function Lens({ open, onClose, id, title, sub, mark, actions, foot, width, children, label }) {
  const box = useRef(null), body = useRef(null)
  const phone = usePhone()
  const drag = useRef(null)
  useEffect(() => { body.current?.scrollTo(0, 0) }, [id])
  useBack(open, box)
  useEffect(() => { if (open && byKey("Enter", " ") && !document.querySelector(".ty-lit")) box.current?.focus({ preventScroll: true }) }, [open])
  useEffect(() => {
    if (!open) return undefined
    const f = (e) => { if (e.key === "Escape" && !e.defaultPrevented && !document.querySelector(".ty-pop, .ty-ask, .ty-lit, .tys-pop")) onClose() }
    window.addEventListener("keydown", f)
    return () => window.removeEventListener("keydown", f)
  }, [open, onClose])
  if (!open) return null
  const down = (e) => { drag.current = { y: e.clientY, d: 0 }; e.currentTarget.setPointerCapture(e.pointerId); box.current.style.transition = "none" }
  const move = (e) => { if (!drag.current) return; drag.current.d = Math.max(0, e.clientY - drag.current.y); box.current.style.transform = `translateY(${drag.current.d}px)` }
  const up = () => { const d = drag.current?.d ?? 0; drag.current = null; box.current.style.transition = "transform 260ms var(--ty-ease)"; if (d > 90) { box.current.style.transform = "translateY(110%)"; setTimeout(onClose, 200) } else box.current.style.transform = "" }
  return createPortal(
    <section ref={box} data-ty-app={floatApp()} className="ty-lens ty-float" data-sheet={phone || undefined} tabIndex={-1} role="dialog" aria-label={label ?? (typeof title === "string" ? title : undefined)} style={width ? { "--lens-w": width } : undefined}>
      <div className="ty-lens-grip" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} />
      <header className="ty-lens-head">
        {mark}
        <div className="ty-lens-title"><b>{title}</b>{sub && <span>{sub}</span>}</div>
        {actions}
        <Button kind="ghost" icon={Cancel01Icon} tip={tx("Kapat", "Close")} tipKey="Esc" onClick={onClose} />
      </header>
      <div ref={body} className="ty-lens-body">{children}</div>
      {foot && <footer className="ty-lens-foot">{foot}</footer>}
    </section>, (!phone && document.querySelector(".ty-paper")) || document.body)
}
