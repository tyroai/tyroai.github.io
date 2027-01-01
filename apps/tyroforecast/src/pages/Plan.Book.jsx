// Defter: aile × ay. Hücredeki ince çubuk hedefe fark; sağa sola çekince değer değişir. Oklarla gezilir, yazmaya başlayınca açılır.
import { memo, useRef, useState } from "react"
import LockKeyholeIcon from "@hugeicons/core-free-icons/LockKeyholeIcon"
import LockKeyholeOpenIcon from "@hugeicons/core-free-icons/LockKeyholeOpenIcon"
import { Icon, clamp, month, monthYear, pct, slug } from "@tyro/ui"
import { FAMILIES, fmt, gapText, shortFamily, signed } from "../state/index.js"
import { cellText } from "./Plan.Edit.jsx"
import { Relief } from "./Plan.Relief.jsx"

const DAMP = [0], FULL = 0.14 // çubuğun dolduğu fark
const Bar = ({ gap }) => { const a = Math.min(1, Math.abs(gap) / FULL) * 50; return <i className="pl-bar" data-down={gap < 0 || undefined}><u style={{ width: `${a}%`, left: gap < 0 ? `${50 - a}%` : "50%" }} /></i> }
const Cell = memo(function Cell({ id, text, gap, label, tip, edited, locked, on, live, tab, light }) {
  return <button type="button" role="gridcell" className="pl-cell" data-c={id} data-light={light} data-edited={edited || undefined} data-locked={locked || undefined} data-on={on || undefined} data-live={live} tabIndex={tab ? 0 : -1} aria-label={label} aria-readonly={locked || undefined} data-tip={tip}><span>{text}</span><Bar gap={gap} /></button>
})

/** grab: { start(m, f), move(oran), end(el) } sürüklerken; open(m, f, el, yazılan) pencere; live: [ay sırası, [aileler], "fill"?] denenen hücreler; onGap(ay sırası, el): açığı kapat */
export function Book({ rows, unit, locks, dry, on, live, phone, onMonth, onLock, onGap, onHover, grab, open, onClear }) {
  const box = useRef(null), drag = useRef(null), [at, setAt] = useState([Math.max(0, rows.findIndex((m) => !locks[m.key])), 0]), f = fmt(unit)
  const col = Math.max(0, rows.findIndex((m) => m.key === on)), year = FAMILIES.map((family, q) => { const v = rows.reduce((a, m) => [a[0] + m.cells[q].value, a[1] + m.cells[q].target], [0, 0]); return { family, v: v[0], gap: v[0] / v[1] - 1 } })
  const cellOf = (e) => { const el = e.target.closest?.(".pl-cell"); return el && { el, pos: el.dataset.c.split("|").map(Number) } }
  const focus = (m, q) => { setAt([m, q]); box.current.querySelector(`[data-c="${m}|${q}"]`)?.focus({ preventScroll: false }) }
  const down = (e) => { const c = cellOf(e); if (!c || e.button) return; setAt(c.pos); if (locks[rows[c.pos[0]].key]) return; drag.current = { ...c, x: e.clientX, y: e.clientY, go: false, id: e.pointerId } }
  const move = (e) => {
    const d = drag.current; if (!d) { const c = e.pointerType !== "touch" && cellOf(e); if (c) onHover(c.pos[0], c.pos[1]); return }
    const dx = e.clientX - d.x; if (!d.go) { if (Math.abs(dx) < 4) return; if (Math.abs(e.clientY - d.y) > Math.abs(dx)) { drag.current = null; return } d.go = true; box.current.setPointerCapture(d.id); grab.start(...d.pos) }
    const span = d.el.clientWidth * (phone ? 0.42 : 0.5); grab.move((dx / span) * FULL * (e.altKey ? 0.25 : 1))
  }
  const up = (e) => { const d = drag.current; drag.current = null; if (d?.go) { grab.end(d.el); d.done = true; skip.current = true; setTimeout(() => { skip.current = false }, 0) } else if (e.type === "pointercancel" && d?.go) grab.cancel() }
  const skip = useRef(false), click = (e) => { const c = cellOf(e); if (c && !skip.current) open(...c.pos, c.el) }
  const keys = (e) => {
    const c = cellOf(e); if (!c) return; const [m, q] = c.pos, step = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }[e.key]
    if (step) { e.preventDefault(); focus(phone ? m : clamp(m + step[0], 0, 11), clamp(q + step[1], 0, 8)); return }
    if (e.key === "Home" || e.key === "End") { e.preventDefault(); focus(e.key === "Home" ? 0 : 11, q) } else if (/^\d$/.test(e.key) && !e.metaKey && !e.ctrlKey) { e.preventDefault(); open(m, q, c.el, e.key) }
    else if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); onClear(m, q) } else if (e.key.toLowerCase() === "l" && !e.metaKey && !e.ctrlKey) { e.preventDefault(); onLock(rows[m].key) }
  }
  const cell = (m, i, q) => { const c = m.cells[q], g = c.value / c.target - 1, locked = !!locks[m.key], isLive = live?.[0] === i && live[1].includes(c.family)
    return <Cell key={m.key} id={`${i}|${q}`} text={cellText(unit, c.value)} gap={g} locked={locked} edited={!!c.edit} on={on === m.key} live={isLive ? (live[2] ?? "") : undefined} tab={phone ? q === at[1] : at[0] === i && at[1] === q} light={`ay-${m.key}-${slug(c.family)}`} label={`${monthYear(m.date)}, ${c.family}: ${f(c.value)}, hedefe ${pct(g, 1)}${locked ? ", kilitli" : ""}`} tip={isLive ? undefined : c.edit ? `${c.edit.why} · ${c.edit.by}` : `Hedef ${f(c.target)} · ${signed(g, 1)}`} /> }
  const bind = { ref: box, onPointerDown: down, onPointerMove: move, onPointerUp: up, onPointerCancel: up, onPointerLeave: () => !drag.current && onHover(null, null), onClick: click, onKeyDown: keys }
  if (phone) {
    const m = rows[col]
    return <div className="pl-list" role="grid" aria-label={`${month(m.date, true)} planı`} {...bind}>
      <header data-light={`ay-${m.key}`}><b>{month(m.date, true)}</b><span>{f(m.value)}</span>{(m.gap < 0 || live?.[1].length > 1) && <button type="button" className="pl-short" data-done={m.gap >= 0 || undefined} onClick={(e) => { e.stopPropagation(); onGap(col, e.currentTarget) }}>{gapText(m, f)}</button>}<Lock m={m} locks={locks} onLock={onLock} /></header>
      {FAMILIES.map((family, q) => <div key={family} role="row"><span>{family}</span>{cell(m, col, q)}</div>)}
    </div>
  }
  return (
    <div className="pl-book" role="grid" aria-label="Plan defteri" {...bind}>
      <Relief gaps={FAMILIES.map((_, q) => rows.map((m) => m.cells[q].value / m.cells[q].target - 1))} dry={dry} draft={!!live} /><Relief side gaps={year.map((y) => [y.gap])} dry={DAMP} />
      <div role="row" className="pl-head"><span />{rows.map((m) => (
        <span key={m.key} role="columnheader" data-on={on === m.key || undefined} data-locked={!!locks[m.key] || undefined}>
          <button type="button" aria-pressed={on === m.key} data-tip={gapText(m, f)} onClick={() => onMonth(on === m.key ? null : m.key)} onPointerEnter={() => onHover(rows.indexOf(m), null)}><b>{month(m.date)}{m.date.getMonth() === 0 && <i> {String(m.date.getFullYear()).slice(2)}</i>}</b><span>{cellText(unit, m.value)}</span></button><Lock m={m} locks={locks} onLock={onLock} />
        </span>))}<span className="pl-unit">{unit === "ton" ? "ton" : "Mn ₺"}</span></div>
      {FAMILIES.map((family, q) => <div key={family} role="row" className="pl-row" data-lit={live?.[1].includes(family) || undefined}>
        <span role="rowheader">{shortFamily(family)}</span>{rows.map((m, i) => cell(m, i, q))}<span className="pl-year"><b data-tip={`Hedefe ${signed(year[q].gap, 1)}`}>{cellText(unit, year[q].v)}</b></span>
      </div>)}
    </div>
  )
}
const Lock = ({ m, locks, onLock }) => <button type="button" className="pl-lock" aria-pressed={!!locks[m.key]} aria-label={`${month(m.date, true)} ${locks[m.key] ? "kilidini aç" : "ayını kilitle"}`} data-tip={locks[m.key] ? "Kilidi aç" : "Kilitle"} onClick={(e) => { e.stopPropagation(); onLock(m.key) }}><Icon of={locks[m.key] ? LockKeyholeIcon : LockKeyholeOpenIcon} size={13} /></button>
