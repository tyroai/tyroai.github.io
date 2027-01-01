// Masadaki nesne: tutulur, kalkar, eğilir, bırakılınca kayar; gölgesini lamba verir. Klavyeyle: oklar taşır, Enter dokunur.
import { createContext, useContext, useEffect, useLayoutEffect, useRef } from "react"
import ArrowUpRight01Icon from "@hugeicons/core-free-icons/ArrowUpRight01Icon"
import { clamp, Icon } from "@tyro/ui"
import { fieldAt } from "./echo.js"

export const DeskCtx = createContext(null)
export const useDesk = () => useContext(DeskCtx)
let top = 10
const STEP = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }

/**
 * id: yer anahtarı · z: masadan yükseklik (px) · ax: yatay çıpa (0 sol, .5 orta) · open: { label, run } sayfasına kapı
 * paper: kâğıt ya da metal; gece kendi ışığı yok, lambaya uzaksa kararır
 * what: ne olduğu; adıyla birlikte ipucunda okunur · more: { label, run } ikinci kapı (kartı çevir, sıradaki ekran)
 * onTap(olay, öğe): sürüklemeden bırakıldı · onDrop(): bırakıldı, true dönerse yerini kendisi yönetir
 */
export function Item({ id, label, z = 12, ax = 0.5, what, open, more, onTap, onDrop, light, gloss, paper, className = "", children, ...rest }) {
  const { lamp, spots, save, edit, fields, dark } = useDesk(), el = useRef(null), body = useRef(null), cast = useRef(null), far = useRef(null), shine = useRef(null), shade = useRef(null), it = useRef(null), press = useRef(null)
  const spot = spots[id]
  useLayoutEffect(() => {
    const { w, h } = lamp.size, x = spot.x * w, y = spot.y * h
    const o = { id, z, ax, el: el.current, body: body.current, cast: cast.current, far: far.current, gloss: shine.current, w: el.current.offsetWidth, h: el.current.offsetHeight, x, y, gx: x, gy: y, rot: spot.rot, gr: spot.rot }
    it.current = o
    const off = lamp.add(o), ro = new ResizeObserver(() => { o.w = el.current?.offsetWidth ?? o.w; o.h = el.current?.offsetHeight ?? o.h; o.dirty = true; lamp.wake() })
    ro.observe(el.current)
    return () => { off(); ro.disconnect() }
  }, []) // eslint-disable-line
  useEffect(() => { const o = it.current; if (!o || o.held || o.busy) return; const { w, h } = lamp.size; if (!w) return; o.gx = spot.x * w; o.gy = spot.y * h; o.gr = spot.rot; if (o.fresh !== false) { o.x = o.gx; o.y = o.gy; o.fresh = false } o.shade = shade.current; o.dirty = true; lamp.wake() })

  const lift = () => { const o = it.current, p = press.current; o.held = true; o.up = 1; p.live = true; p.dx = o.x - p.x; p.dy = o.y - p.y; el.current.style.zIndex = ++top; el.current.dataset.held = ""; navigator.vibrate?.(8); lamp.wake() }
  const down = (e) => {
    if (e.button || e.target.closest("input, .sgm-go, [data-still]")) return
    const r = lamp.stage().getBoundingClientRect(), p = (press.current = { x: e.clientX - r.left, y: e.clientY - r.top, cx: e.clientX, cy: e.clientY, r, id: e.pointerId, touch: e.pointerType === "touch", live: false })
    el.current.style.zIndex = ++top
    // Parmakla: kısa basılı tutunca kalkar, yoksa sayfa kayar
    if (p.touch) p.timer = setTimeout(() => press.current === p && lift(), 170)
  }
  const move = (e) => {
    const p = press.current, o = it.current
    if (!p || e.pointerId !== p.id) return
    const far2 = Math.hypot(e.clientX - p.cx, e.clientY - p.cy)
    if (!p.live) { if (far2 < 5) return; if (p.touch) { clearTimeout(p.timer); press.current = null; return } lift(); try { el.current.setPointerCapture(e.pointerId) } catch { /* işaretçi bitti */ } }
    const { w, h } = lamp.size
    o.gx = clamp(e.clientX - p.r.left + p.dx, w * 0.02, w * 0.98); o.gy = clamp(e.clientY - p.r.top + p.dy, h * 0.03, h * 0.97); lamp.wake()
  }
  const up = (e) => {
    const p = press.current, o = it.current; press.current = null
    if (!p) return
    clearTimeout(p.timer)
    if (p.live) {
      o.held = false; o.up = 0; delete el.current.dataset.held
      const { w, h } = lamp.size; o.gx = clamp(o.gx + o.vx * 0.07, w * 0.04, w * 0.96); o.gy = clamp(o.gy + o.vy * 0.07, h * 0.05, h * 0.95); lamp.wake()
      if (!onDrop?.(o)) save(id, { x: o.gx / w, y: o.gy / h })
      return
    }
    if (e.type === "pointercancel") return
    const f = id !== "isimlik" && fieldAt(body.current, fields, e.clientX, e.clientY)
    if (f) edit(f.key, f.index); else onTap?.(e.target)
  }
  useEffect(() => { const n = el.current, f = (e) => press.current?.live && e.cancelable && e.preventDefault(); n.addEventListener("touchmove", f, { passive: false }); return () => n.removeEventListener("touchmove", f) }, [])
  const key = (e) => {
    if (e.target !== el.current) return
    const s = STEP[e.key], o = it.current
    if (s) { e.preventDefault(); const { w, h } = lamp.size, k = e.shiftKey ? 40 : 12; o.gx = clamp(o.gx + s[0] * k, w * 0.04, w * 0.96); o.gy = clamp(o.gy + s[1] * k, h * 0.05, h * 0.95); el.current.style.zIndex = ++top; lamp.wake(); save(id, { x: o.gx / w, y: o.gy / h }) }
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onTap?.(e.target) }
  }
  return (
    <div ref={el} className={`sgm-item ${className}`} data-id={id} data-light={light} tabIndex={0} role="group" aria-label={label} data-tip={what ? `${label}: ${what}` : undefined} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onKeyDown={key} onLostPointerCapture={up} onDragStart={(e) => e.preventDefault()} {...rest}>
      <i ref={far} className="sgm-far" /><i ref={cast} className="sgm-cast" />
      <div ref={body} className="sgm-body">{children}{gloss && <i className="sgm-gloss"><i ref={shine} /></i>}{paper && dark && <i ref={shade} className="sgm-shade" />}<i className="sgm-rim" /><i className="sgm-echo" hidden /></div>
      {open && <span className="sgm-go" data-tip=""><button type="button" onClick={open.run}>{open.label}<Icon of={ArrowUpRight01Icon} size={14} /></button>{more && <button type="button" onClick={more.run}>{more.label}</button>}</span>}
    </div>
  )
}
