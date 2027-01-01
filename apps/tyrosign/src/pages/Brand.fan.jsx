import { useEffect, useMemo, useRef, useState } from "react"
import { Orb, usePhone, useSize } from "@tyro/ui"
import { company } from "@tyro/world"
import { Mark, MARKS, pal, PALETTES } from "../brand/index.js"

const DEG = Math.PI / 180, N = PALETTES.length
/** Yelpazenin ölçüsü: masaüstünde sol alt köşeden çeyrek, telefonda alttan yarım açılır */
function shape(w, h, phone) {
  if (!w || !h) return null
  if (phone) { const L = Math.min(h - 62, (w / 2 - 10) / 0.79), B = L * 0.235; return { L, B, x: w / 2, y: h - 40, from: -44, to: 44, pin: 46 } }
  const L = Math.min((h - 78) / 1.13, w * 0.515, 820), B = L * 0.212
  return { L, B, x: B * 0.5 + L * 0.055 + 16, y: h - B * 0.72, from: -3, to: 79, pin: B * 0.66 }
}
/** Seçili kanadın iki yanı biraz daha açılır */
function spread(g, lit) { const gap = Array.from({ length: N - 1 }, (_, k) => (k === lit || k === lit - 1 ? 1.34 : 1)), sum = gap.reduce((a, b) => a + b, 0), out = [g.from]; gap.forEach((v) => out.push(out[out.length - 1] + ((g.to - g.from) * v) / sum)); return out }

/**
 * Renk kartelası yelpazesi: sekiz kanat sekiz palet, ucunda onu giyen şirketlerin işareti.
 * İşareti başka kanada taşı (ya da kanada dokun): şirket renk değiştirir. onTry: taşırken önizleme
 */
export function Fan({ companies, focus, onFocus, onWear, onTry }) {
  const phone = usePhone(), [box, { w, h }] = useSize(), g = useMemo(() => shape(w, h, phone), [w, h, phone]), [open, setOpen] = useState(false), [over, setOver] = useState(null)
  const drag = useRef(null), moved = useRef(false), seats = useRef({})
  useEffect(() => { if (!g || open) return undefined; const t = setTimeout(() => setOpen(true), 60); return () => clearTimeout(t) }, [g, open])
  useEffect(() => { const f = (e) => { if (e.key === "Escape" && drag.current?.on) { e.preventDefault(); e.stopImmediatePropagation(); end(null) } }; window.addEventListener("keydown", f, true); return () => window.removeEventListener("keydown", f, true) })
  const lit = over ?? PALETTES.findIndex((p) => p.id === companies[focus].palette)
  const angles = g ? (open ? spread(g, lit) : Array(N).fill((g.from + g.to) / 2)) : []
  const where = (x, y) => { const r = box.current.getBoundingClientRect(), dx = x - r.left - g.x, dy = y - r.top - g.y, d = Math.hypot(dx, dy), a = Math.atan2(dx, -dy) / DEG; if (d < g.L * 0.26 || d > g.L * 1.2 || a < g.from - 9 || a > g.to + 9) return null; return angles.reduce((b, v, k) => (Math.abs(v - a) < Math.abs(angles[b] - a) ? k : b), 0) }
  function end(k) {
    const d = drag.current; if (!d) return
    drag.current = null; d.el.style.removeProperty("--dx"); d.el.style.removeProperty("--dy"); delete d.el.dataset.held
    setOver(null); onTry(null)
    if (k != null && PALETTES[k].id !== companies[d.id].palette) onWear(d.id, PALETTES[k].id)
  }
  const down = (e, id) => { if (e.button) return; moved.current = false; drag.current = { id, el: e.currentTarget, x: e.clientX, y: e.clientY, k: null, on: false, seat: seats.current[id] }; e.currentTarget.setPointerCapture(e.pointerId) }
  const move = (e) => {
    const d = drag.current; if (!d) return
    const dx = e.clientX - d.x, dy = e.clientY - d.y
    if (!d.on && Math.hypot(dx, dy) < 6) return
    if (!d.on) { d.on = moved.current = true; d.el.dataset.held = ""; document.dispatchEvent(new Event("scroll")); onFocus(d.id) } // açık ipucu kapansın
    d.el.style.setProperty("--dx", `${dx}px`); d.el.style.setProperty("--dy", `${dy}px`)
    const k = where(e.clientX, e.clientY)
    if (k !== d.k) { d.k = k; setOver(k); onTry(k == null ? null : { id: d.id, palette: PALETTES[k].id }) }
  }
  const up = () => { const d = drag.current; if (d?.on) end(d.k); else drag.current = null }
  const keys = (e, id) => { const s = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!s) return; e.preventDefault(); const k = PALETTES.findIndex((p) => p.id === companies[id].palette); onWear(id, PALETTES[(k + s + N) % N].id) }
  const seat = {}
  return (
    <div ref={box} className="sgb-fan" data-open={open || undefined} data-dragging={over != null || undefined} style={g ? { "--L": `${g.L}px`, "--B": `${g.B}px`, "--px": `${g.x}px`, "--py": `${g.y}px` } : undefined}>
      {g && <>
        <i className="sgb-target" data-light="paletler" style={phone ? { left: 8, right: 8, top: 0, bottom: 0 } : { left: 8, top: g.y - g.L - 14, width: g.x + g.L, height: g.L + g.B * 0.7 }} />
        {PALETTES.map((p, k) => { const t = pal(p.id).tones, on = k === lit; return (
          <button key={p.id} type="button" className="sgb-blade" data-on={on || undefined} data-flip={angles[k] < -8 || undefined} aria-label={p.label} aria-pressed={on} onClick={() => onWear(focus, p.id)}
            style={{ zIndex: on ? 20 : k + 1, transform: `rotate(${angles[k]}deg) translateY(${on ? -g.L * 0.032 : 0}px)` }}>
            <span className="sgb-paper">{t.map((c, n) => <i key={c} style={{ background: c, flex: [1.42, 0.86, 0.86, 1.42, 1.9][n] }}>{n === 3 && <b style={{ color: pal(p.id).onAccent }}>{p.label}</b>}</i>)}</span>
          </button>) })}
        <span className="sgb-pin" style={{ width: g.pin, height: g.pin }}><Orb size={g.pin * 0.74} /></span>
        <div className="sgb-marks">
          {MARKS.map(({ companyId: id }) => {
            const d = drag.current, held = d?.on && d.id === id, k = PALETTES.findIndex((p) => p.id === companies[id].palette), q = pal(PALETTES[held ? over ?? k : k].id), s = (seat[k] = (seat[k] ?? -1) + 1), a = angles[k] * DEG, r = g.L - g.B * 0.5 - s * g.B * 0.56 + (k === lit ? g.L * 0.032 : 0), on = id === focus, at = (held && d.seat) || { x: g.x + Math.sin(a) * r, y: g.y - Math.cos(a) * r }; seats.current[id] = at
            return <button key={id} type="button" className="sgb-token" data-on={on || undefined} data-light={on ? "isaret" : undefined} aria-label={`${company(id).short}, ${pal(companies[id].palette).label}`} aria-current={on || undefined} data-tip={company(id).short} onPointerDown={(e) => down(e, id)} onPointerMove={move} onPointerUp={up} onPointerCancel={() => end(null)} onKeyDown={(e) => keys(e, id)} onClick={() => { if (!moved.current) onFocus(id, on) }}
              style={{ "--x": `${at.x}px`, "--y": `${at.y}px`, "--c": q.accent, "--g": q.ground }}><Mark company={id} size={Math.round(g.B * (phone ? 0.44 : 0.4))} /></button>
          })}
        </div>
      </>}
    </div>
  )
}
