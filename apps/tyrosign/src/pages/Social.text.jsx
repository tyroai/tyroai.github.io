// Yerinde yazma: görseldeki başlık ve alt satır, durduğu yerde yazılır. Harfler SVG'nin kendisidir; üstünde yalnız imleç taşıyan saydam bir alan durur.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react"
import { surfaceSvg } from "../cards/index.jsx"

const MARKS = { title: "\u00a7BASLIK", sub: "\u00a7ALT" }
/** Hangi <text> öğeleri başlık, hangileri alt satır: işaretli bir çizimden okunur, tasarım değişse de bulunur */
function slots(me, kind, dark) {
  const d = new DOMParser().parseFromString(surfaceSvg(me, kind, { dark, title: MARKS.title, sub: MARKS.sub }), "image/svg+xml"), all = [...d.querySelectorAll("text")], find = (k) => all.findIndex((t) => t.textContent.includes(MARKS[k]))
  const at = { title: find("title"), sub: find("sub") }
  return Object.fromEntries(["title", "sub"].filter((k) => at[k] >= 0).map((k) => [k, { from: at[k], after: all.length - 1 - at[k] }]))
}
/** Çizilen <text> öğelerinden başlığın ve alt satırın payı. Sığmayan yazı kaç satıra bölünürse bölünsün doğru yer bulunur. */
function share(all, slot, gone) {
  const [a, b] = Object.keys(slot).sort((x, y) => slot[x].from - slot[y].from), n = all.length, size = (t) => t?.getAttribute("font-size"), out = {}
  if (!a) return out
  const gap = b ? slot[b].from - slot[a].from - 1 : 0
  let end = n - 1 - slot[a].after
  if (b) {
    let last = n - 1 - slot[b].after, first = last
    if (gone === b) end = last - gap
    else { while (first - 1 > slot[a].from + gap - (gone === a ? 1 : 0) && size(all[first - 1]) === size(all[last])) first--; out[b] = all.slice(first, last + 1); end = first - 1 - gap }
  }
  if (gone !== a) out[a] = all.slice(slot[a].from, end + 1)
  return out
}
export function Editable({ host, me, kind, dark, svgKey, onDraft, onCommit }) {
  const [spot, setSpot] = useState({}), [edit, setEdit] = useState(null), area = useRef(null), caret = useRef(null), slot = useMemo(() => slots(me, kind, dark), [me, kind, dark]), [font, setFont] = useState(false)
  useEffect(() => { let on = true; document.fonts?.ready.then(() => on && setFont(true)); return () => { on = false } }, []) // yazı tipi geç gelirse yeniden ölç
  useLayoutEffect(() => {
    const svg = host?.querySelector("svg")
    if (!svg) return
    const gone = edit && !edit.v.trim() ? edit.key : null, out = {}
    for (const [k, list] of Object.entries(share([...svg.querySelectorAll("text")], slot, gone))) {
      if (!list.length) continue
      const css = getComputedStyle(list[0]), b = list.map((t) => t.getBBox()), x = Math.min(...b.map((q) => q.x)), y = b[0].y, X = Math.max(...b.map((q) => q.x + q.width)), Y = b[b.length - 1].y + b[b.length - 1].height
      out[k] = { x, y, w: X - x, h: Y - y, line: b.length > 1 ? b[1].y - b[0].y : b[0].height, size: parseFloat(css.fontSize), weight: css.fontWeight, gap: css.letterSpacing, anchor: list[0].getAttribute("text-anchor") ?? "start", fill: list[0].getAttribute("fill"), lines: list.map((t) => t.textContent) }
    }
    setSpot((p) => { const n = gone && p[gone] ? { ...out, [gone]: { ...p[gone], lines: [""] } } : out; return JSON.stringify(n) === JSON.stringify(p) ? p : n })
  }, [svgKey, slot, host, edit, font])
  // Yazı ikinci satıra taşınca alanın değeri (boşluk yerine satır sonu) değişir; imleç kaldığı yerde tutulur
  const shown = edit && spot[edit.key]?.lines.join("\n")
  useLayoutEffect(() => { const c = caret.current; if (c && area.current) area.current.setSelectionRange(c[0], c[1]) }, [edit?.v, shown])
  const begin = (key) => { const v = spot[key].lines.join(" "); caret.current = null; setEdit({ key, from: v, v }); requestAnimationFrame(() => { area.current?.focus({ preventScroll: true }); area.current?.select() }) }
  const end = (keep) => { const e = edit; if (!e) return; setEdit(null); onDraft(null); if (keep && e.v.trim() !== e.from.trim()) onCommit(e.key, e.v.trim()) }
  const type = (e) => { const v = e.target.value.replace(/\n/g, " ").slice(0, 90); const at = Math.min(v.length, e.target.selectionStart); caret.current = [at, at]; setEdit((s) => ({ ...s, v })); onDraft({ [edit.key]: v }) }
  return Object.entries(spot).map(([k, s]) => {
    const on = edit?.key === k, joined = s.lines.join("\n"), v = on ? (joined.replace(/\n/g, " ") === edit.v.trimEnd() ? joined + edit.v.slice(edit.v.trimEnd().length) : edit.v) : "", mid = s.anchor === "middle", room = s.size * (s.lines.length > 1 ? 0.3 : 1.2), box = { left: s.x - (mid ? room : s.anchor === "end" ? room : 0), top: s.y, width: s.w + (mid ? room * 2 : room), height: Math.max(s.h, s.line * s.lines.length) }
    return on
      ? <textarea key={k} ref={area} className="sgs-type" rows={1} spellCheck={false} aria-label={k === "title" ? "Başlık" : "Alt satır"} value={v} style={{ ...box, fontSize: s.size, fontWeight: s.weight, letterSpacing: s.gap, lineHeight: `${s.line}px`, textAlign: { middle: "center", end: "right" }[s.anchor] ?? "left", caretColor: s.fill }} onChange={type} onSelect={(e) => { caret.current = [e.target.selectionStart, e.target.selectionEnd] }} onBlur={() => end(true)} onPointerDown={(e) => e.stopPropagation()} onKeyDown={(e) => { e.stopPropagation(); if (e.key === "Enter") { e.preventDefault(); end(true) } if (e.key === "Escape") { e.preventDefault(); end(false) } }} />
      : <button key={k} type="button" className="sgs-tap" aria-label={`${k === "title" ? "Başlık" : "Alt satır"}: ${s.lines.join(" ")}`} style={{ left: s.x - s.size * 0.22, top: s.y - s.size * 0.06, width: s.w + s.size * 0.44, height: s.h + s.size * 0.12 }} onPointerDown={(e) => e.stopPropagation()} onClick={(e) => { e.stopPropagation(); begin(k) }} />
  })
}
