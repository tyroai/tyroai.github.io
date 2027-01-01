import { useRef, useState } from "react"
import Delete02Icon from "@hugeicons/core-free-icons/Delete02Icon"
import CandyIcon from "@hugeicons/core-free-icons/CandyIcon"
import Megaphone01Icon from "@hugeicons/core-free-icons/Megaphone01Icon"
import Moon02Icon from "@hugeicons/core-free-icons/Moon02Icon"
import MoonStarIcon from "@hugeicons/core-free-icons/MoonStarIcon"
import SaleTag01Icon from "@hugeicons/core-free-icons/SaleTag01Icon"
import SparklesIcon from "@hugeicons/core-free-icons/SparklesIcon"
import { Icon } from "@tyro/ui"

const MARK = { ramazan: Moon02Icon, bayram: CandyIcon, kurban: MoonStarIcon, yilbasi: SparklesIcon, kampanya: Megaphone01Icon, zam: SaleTag01Icon }
export const iconOf = (s) => MARK[s.stone?.key ?? s.kind]

/** Taşların sırası: çakışan taş bir üst sıraya çıkar */
export function rowsOf(stones, x, min) {
  const ends = []
  return stones.map((s) => { const a = x(s.week), wide = Math.max(min, x(s.week + s.len) - a), r = ends.findIndex((e) => e <= a + 1), row = r < 0 ? ends.length : r; ends[row] = a + wide; return { s, a, wide, row } })
}
/**
 * Taş yolu. Takvim taşları toprağa gömülüdür (yerinden oynamaz); kampanya ve zam taşları çizginin üstünde durur:
 * sürüklenir (hafta), sağ ucundan uzatılır, yukarı ya da aşağı atılınca silinir. Boş yere dokununca yeni kampanya düşer.
 * s.off: süzgeçteki ürüne dokunmayan taş (soluk durur, ışık düşürmez)
 * onMove(id, { weeks | len }, bitti) · onDrop(id) silindi · onPick(taş, öğe) · onAdd(hafta)
 */
export function Stones({ stones, x, base, w, now, free, onMove, onDrop, onPick, onAdd, onHover, picked, tip }) {
  const [ghost, setGhost] = useState(null), rail = useRef(null), seen = (s) => x(s.week) < w - 6 && x(s.week + s.len) > 6
  const own = rowsOf(stones.filter((s) => !s.fixed && seen(s)), x, 24), fixed = stones.filter((s) => s.fixed && seen(s))
  const weekAt = (e) => { const i = x.invert(e.clientX - rail.current.getBoundingClientRect().left); return i == null ? null : Math.floor(i) }
  const busy = (i) => own.some((o) => i >= o.s.week - 1 && i < o.s.week + o.s.len)
  const hoverRail = (e) => { const i = e.target === rail.current && !e.buttons ? weekAt(e) : null; setGhost(i != null && i > now && x(i + 3) < w - 4 && !busy(i) ? i : null) }
  return (
    <div ref={rail} className="uf-rail" style={{ top: base - 26 }} onPointerMove={onAdd && hoverRail} onPointerLeave={() => setGhost(null)} onClick={(e) => { if (onAdd && e.target === rail.current) { const i = weekAt(e); if (i > now && !busy(i)) { setGhost(null); onAdd(i) } } }}>
      {ghost != null && <span className="uf-ghost" style={{ left: x(ghost), width: Math.max(24, x(ghost + 3) - x(ghost)) }}>+</span>}
      {fixed.map((s) => { const a = x(s.week); return (
        <button key={s.id} type="button" className="uf-stone" data-fixed data-past={s.past || undefined} data-on={picked === s.id || undefined} data-light={`olay-${s.id}`} style={{ left: a, width: Math.max(18, x(s.week + s.len) - a) }} aria-label={s.label} data-tip={tip ? tip(s) || undefined : s.label}
          onPointerEnter={() => onHover?.(s.id)} onPointerLeave={() => onHover?.(null)} onClick={(e) => onPick?.(s, e.currentTarget)}><Icon of={iconOf(s)} size={12} weight={1.8} /></button>) })}
      {own.map((o) => <Stone key={o.s.id} {...o} per={x.per} free={free && !o.s.past} on={picked === o.s.id} tip={tip} onMove={onMove} onDrop={onDrop} onPick={onPick} onHover={onHover} />)}
    </div>
  )
}
const THROW = 52
function Stone({ s, a, wide, row, per, free, on, tip, onMove, onDrop, onPick, onHover }) {
  const d = useRef(null), [out, setOut] = useState(null)
  const down = (e) => {
    if (e.button) return
    e.stopPropagation()
    const r = e.currentTarget.getBoundingClientRect()
    d.current = { x: e.clientX, y: e.clientY, grow: free && r.right - e.clientX < Math.min(10, r.width * 0.3), moved: false, len: s.len }
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  const patch = (e) => { const n = Math.round((e.clientX - d.current.x) / per); return d.current.grow ? { len: Math.max(1, Math.min(12, d.current.len + n)) } : { weeks: n } }
  const move = (e) => {
    const q = d.current
    if (!q || !free) return
    if (!q.moved) { if (Math.hypot(e.clientX - q.x, e.clientY - q.y) < 4) return; q.moved = true }
    const dy = e.clientY - q.y, away = !q.grow && Math.abs(dy) > THROW
    setOut(q.grow ? null : { dy: Math.abs(dy) > 14 ? dy : 0, away })
    if (away !== q.away) { q.away = away; if (away) onMove(s.id, { pct: 0 }, false) }
    if (!away) onMove(s.id, patch(e), false)
  }
  const up = (e) => { const q = d.current, last = q && patch(e); d.current = null; setOut(null); if (!q) return; if (!q.moved) onPick?.(s, e.currentTarget); else if (q.away) onDrop(s.id); else onMove(s.id, last, true) }
  const cancel = () => { d.current = null; setOut(null); onMove?.(s.id, null, false) }
  const key = (e) => {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onPick?.(s, e.currentTarget); return }
    if (e.key === "Escape" && d.current) { e.stopPropagation(); cancel(); return }
    if (!free) return
    const n = { ArrowLeft: -1, ArrowRight: 1 }[e.key]
    if (n) { e.preventDefault(); onMove(s.id, e.shiftKey ? { len: Math.max(1, Math.min(12, s.len + n)) } : { weeks: n }, true) }
    if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); onDrop(s.id) }
  }
  return (
    <button type="button" className="uf-stone" data-kind={s.kind} data-off={s.off || undefined} data-free={free || undefined} data-past={s.past || undefined} data-on={on || undefined} data-away={out?.away || undefined} data-held={!!out || undefined} data-light={`olay-${s.id}`} aria-label={`${s.label}, ${s.len} hafta`} data-tip={out ? undefined : tip ? tip(s) || undefined : s.label}
      style={{ left: a, width: wide, bottom: `calc(100% - 26px + ${row * 24}px)`, translate: out?.dy ? `0 ${out.dy}px` : undefined }}
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={cancel} onClick={(e) => { if (!e.detail) onPick?.(s, e.currentTarget) }} onKeyDown={key} onPointerEnter={() => onHover?.(s.id)} onPointerLeave={() => onHover?.(null)}>
      <Icon of={out?.away ? Delete02Icon : iconOf(s)} size={13} weight={1.8} />
      {free && wide > 30 && <i className="uf-grip" />}
    </button>
  )
}
