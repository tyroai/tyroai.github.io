import { useEffect, useMemo, useRef, useState } from "react"
import { fold, tx } from "./lib/format.js"

/**
 * Defter: ince çizgili tablo. Uzun listeyi parça parça çizer.
 * columns: [{ key, title, get(row) → sıralama/arama değeri, render(row), right, width, total(rows), tip, sort: false, hide: "sm" }]
 * rows · id(row) · picked · onPick(row) · find (arama metni) · search(row) → ekranda yazmayan ama aranacak sözler · group(row) → başlık · sortBy: ["kolon", -1] · foot: alt toplam satırı
 */
export function Ledger({ columns, rows, id = (r) => r.id, picked, onPick, find = "", search, group, sortBy, dense, foot, height, empty = tx("Kayıt yok", "Nothing here"), label }) {
  const [sort, setSort] = useState(sortBy ?? null)
  const [n, setN] = useState(80)
  const end = useRef(null)
  const val = (c, r) => (c.get ? c.get(r) : r[c.key])
  const list = useMemo(() => {
    const q = fold(find).split(/\s+/).filter(Boolean)
    let out = q.length ? rows.filter((r) => { const t = fold(`${columns.map((c) => val(c, r)).join(" ")} ${search?.(r) ?? ""}`); return q.every((w) => t.includes(w)) }) : rows
    if (sort) {
      const c = columns.find((x) => x.key === sort[0])
      if (c) out = [...out].sort((a, b) => { const x = val(c, a), y = val(c, b); if (x == null) return 1; if (y == null) return -1; return (typeof x === "string" ? x.localeCompare(y, "tr") : x - y) * sort[1] })
    }
    if (group) { const seen = new Map(); out.forEach((r) => { const g = group(r); seen.has(g) ? seen.get(g).push(r) : seen.set(g, [r]) }); out = [...seen].flatMap(([g, rs]) => [{ __g: g, __n: rs.length }, ...rs]) }
    return out
  }, [rows, find, sort, columns, group]) // eslint-disable-line
  useEffect(() => setN(80), [rows, find, sort])
  useEffect(() => {
    if (!end.current) return undefined
    const io = new IntersectionObserver((e) => e[0].isIntersecting && setN((k) => k + 120), { rootMargin: "600px" })
    io.observe(end.current)
    return () => io.disconnect()
  }, [list.length > n]) // eslint-disable-line
  const flip = (c) => setSort((s) => (s?.[0] === c.key ? [c.key, -s[1]] : [c.key, c.right ? -1 : 1]))
  const keys = (e, r) => {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onPick(r) }
    const d = { ArrowDown: "nextElementSibling", ArrowUp: "previousElementSibling", j: "nextElementSibling", k: "previousElementSibling" }[e.key]
    if (d) { let t = e.currentTarget[d]; while (t && !t.hasAttribute("tabindex")) t = t[d]; if (t) { e.preventDefault(); t.focus() } }
  }
  const data = list.filter((r) => !r.__g)
  return (
    <div className="ty-ledger" data-dense={dense || undefined} style={height ? { maxHeight: height, overflow: "auto" } : undefined}>
      <table aria-label={label}>
        <colgroup>{columns.map((c) => <col key={c.key} style={c.width ? { width: c.width } : undefined} />)}</colgroup>
        <thead><tr>{columns.map((c) => (
          <th key={c.key} scope="col" data-r={c.right || undefined} aria-sort={sort?.[0] === c.key ? (sort[1] > 0 ? "ascending" : "descending") : undefined}>
            {c.sort === false ? c.title : <button type="button" data-tip={c.tip} onClick={() => flip(c)}>{c.title}{sort?.[0] === c.key && <svg viewBox="0 0 8 8" aria-hidden="true"><path d={sort[1] > 0 ? "M4 1.500 7 6H1z" : "M4 6.500 1 2h6z"} fill="currentColor" /></svg>}</button>}
          </th>))}</tr></thead>
        <tbody>
          {list.slice(0, n).map((r) => (r.__g
            ? <tr key={`g-${r.__g}`} className="ty-ledger-group"><td colSpan={columns.length}>{r.__g} <span className="ty-tab">· {r.__n}</span></td></tr>
            : (
              <tr key={id(r)} tabIndex={onPick ? 0 : undefined} aria-selected={onPick ? picked === id(r) : undefined} data-light={`row-${id(r)}`} onClick={onPick && (() => onPick(r))} onKeyDown={onPick && ((e) => e.target === e.currentTarget && keys(e, r))}>
                {columns.map((c) => <td key={c.key} data-r={c.right || undefined}>{c.render ? c.render(r) : val(c, r)}</td>)}
              </tr>)))}
          {!data.length && <tr><td colSpan={columns.length} className="ty-3" style={{ textAlign: "center", height: "6rem" }}>{empty}</td></tr>}
        </tbody>
        {(foot || columns.some((c) => c.total)) && data.length > 0 && <tfoot><tr>{columns.map((c, i) => <td key={c.key} data-r={c.right || undefined}>{c.total ? c.total(data) : i === 0 ? (foot ?? "") : ""}</td>)}</tr></tfoot>}
      </table>
      {list.length > n && <div ref={end} style={{ height: 1 }} />}
    </div>
  )
}
