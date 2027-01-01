// Sanal defter: yalnız ekrandaki satırlar çizilir, sayısı kaç olursa olsun akar.
import { forwardRef, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from "react"
import { clamp, num } from "@tyro/ui"

const ROW = 40, HEAD = 32, OVER = 6
/** rows: satır numaraları · row(no) → satır · columns: Ledger sütunları · sort: [anahtar, yön] · onView(numaralar, ilk satır sırası) · ref: { to(sıra) } */
export const Roll = forwardRef(function Roll({ rows, row, columns, sort, onSort, picked, onPick, onView, empty = "Kayıt yok", label, pad = 84 }, api) {
  const box = useRef(null), [v, setV] = useState({ a: 0, b: 30 }), [cur, setCur] = useState(0), raf = useRef(0), want = useRef(null), cols = useMemo(() => columns.map((c) => c.width ?? "minmax(0, 1fr)").join(" "), [columns]), least = columns.reduce((s, c) => s + (parseFloat(c.width) || (pad > 100 ? 0 : 12)), 0)
  const read = () => { raf.current = 0; const el = box.current; if (!el) return; const a = Math.max(0, Math.floor(el.scrollTop / ROW)), n = Math.ceil((el.clientHeight - HEAD) / ROW); setV((p) => (p.a === a && p.b === a + n ? p : { a, b: a + n })) }
  const scroll = () => { if (!raf.current) raf.current = requestAnimationFrame(read) }
  useLayoutEffect(() => { box.current.scrollTop = 0; setCur(0); read() }, [rows]) // eslint-disable-line
  useEffect(() => { const ob = new ResizeObserver(read); ob.observe(box.current); return () => { ob.disconnect(); cancelAnimationFrame(raf.current); raf.current = 0 } }, []) // eslint-disable-line
  useEffect(() => { onView?.(rows.slice(v.a, Math.max(v.a + 1, v.b - Math.floor(pad / ROW))), v.a) }, [v, rows]) // eslint-disable-line
  useLayoutEffect(() => { if (want.current == null) return; const el = box.current.querySelector(`[data-i="${want.current}"]`); if (el) { want.current = null; el.focus({ preventScroll: true }) } }) // satır çizilince odak ona geçer
  useImperativeHandle(api, () => ({ to: (i) => { box.current.scrollTop = i * ROW } }), [])
  const go = (i) => { const k = clamp(i, 0, rows.length - 1), el = box.current, y = k * ROW; setCur(k); want.current = k; if (y < el.scrollTop) el.scrollTop = y; else if (y + ROW > el.scrollTop + el.clientHeight - HEAD - pad) el.scrollTop = y + ROW - el.clientHeight + HEAD + pad; read() }
  const key = (e) => { const page = v.b - v.a - 3, d = { ArrowDown: 1, ArrowUp: -1, PageDown: page, PageUp: -page, Home: -1e9, End: 1e9 }[e.key]; if (e.target.dataset.i == null) return; if (d) { e.preventDefault(); go(Number(e.target.dataset.i) + d) } else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onPick(rows[Number(e.target.dataset.i)]) } }
  const from = Math.max(0, v.a - OVER), shown = rows.slice(from, v.b + OVER), stop = clamp(cur, from, from + shown.length - 1)
  return (
    <div ref={box} className="gg-roll" role="table" aria-label={label} aria-rowcount={rows.length + 1} onScroll={scroll} onKeyDown={key} style={{ "--cols": cols, "--least": `${least}rem` }}>
      <div className="gg-roll-head" role="row">{columns.map((c) => { const on = sort[0] === c.key; return <span key={c.key} role="columnheader" data-r={c.right || undefined} aria-sort={on ? (sort[1] > 0 ? "ascending" : "descending") : undefined}><button type="button" onClick={() => onSort(c.key)}>{c.title}{on && <i data-up={sort[1] > 0 || undefined} />}</button></span> })}</div>
      {rows.length ? <div className="gg-roll-body" style={{ height: rows.length * ROW + pad }}>
        {shown.map((no, j) => { const r = row(no), i = from + j; return (
          <div key={no} role="row" aria-rowindex={i + 2} aria-selected={picked === no || undefined} data-i={i} tabIndex={i === stop ? 0 : -1} className="gg-roll-row" style={{ transform: `translateY(${i * ROW}px)` }} onClick={() => { setCur(i); onPick(no) }}>
            {columns.map((c) => <span key={c.key} role="cell" data-r={c.right || undefined}>{c.render ? c.render(r) : r[c.key]}</span>)}
          </div>) })}
      </div> : <p className="gg-roll-none">{empty}</p>}
      <span className="ty-sr" aria-live="polite">{num(rows.length)} kayıt</span>
    </div>
  )
})
