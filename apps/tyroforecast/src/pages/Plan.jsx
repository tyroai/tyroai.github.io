// Plan: on iki ay on iki kalıp. Açık ay ışıkla doludur, kilitlenince mürekkep olur; tel hedeftir. Altındaki defter aynı sütunların içi.
import "./Plan.css"
import { useEffect, useMemo, useRef, useState } from "react"
import CalendarSyncIcon from "@hugeicons/core-free-icons/Calendar03Icon"
import FileExportIcon from "@hugeicons/core-free-icons/FileExportIcon"
import { Button, Delta, Dock, Hero, Num, Orb, Segmented, Stage, Why, isCalm, lightTarget, linear, month, slug, toast, useKeys, usePhone, useReveal, useRoute, useSize, useSpring, useTheme } from "@tyro/ui"
import { FAMILIES, WHY, clearCell, editCell, fmt, followCalendar, numOf, refocus, shortFamily, store, toggleLock, usePlan, useView, view, worldOf } from "../state/index.js"
import { exportPlan } from "../state/commands.js"
import { paletteOf, smooth } from "../ufuk/paint.js"
import { hazeOf, paintCols } from "./Plan.cols.js"
import { Book } from "./Plan.Book.jsx"
import { Relief } from "./Plan.Relief.jsx"
import { Chain } from "./Plan.Chain.jsx"
import { EditPop, Edits } from "./Plan.Edit.jsx"

/** Kilitler değişince mürekkep soldan sağa kurur (ya da çözülür) */
function useDry(keys, locks) {
  const goal = keys.map((k) => (locks[k] ? 1 : 0)), cur = useRef(goal), [, tick] = useState(0), id = goal.join("")
  useEffect(() => {
    if (isCalm()) { cur.current = goal; tick((n) => n + 1); return undefined }
    const from = [...cur.current], turn = goal.map((g, i) => (g !== from[i] ? i : -1)).filter((i) => i >= 0), t0 = performance.now(); let raf
    const f = (t) => { let on = false; cur.current = goal.map((g, i) => { const k = turn.indexOf(i); if (k < 0) return g; const p = Math.min(1, Math.max(0, (t - t0 - k * 85) / 620)); if (p < 1) on = true; return from[i] + (g - from[i]) * smooth(p) }); tick((n) => n + 1); if (on) raf = requestAnimationFrame(f) }
    if (turn.length) raf = requestAnimationFrame(f)
    return () => cancelAnimationFrame(raf)
  }, [id]) // eslint-disable-line
  return cur.current
}

export default function Plan() {
  const w = usePlan(), s = store.use(), { unit } = useView(), phone = usePhone(), { query, go } = useRoute("ufuk"), f = fmt(unit)
  const [edit, setEdit] = useState(null), [hover, setHover] = useState([null, null]), last = useRef(WHY[0]), grabbed = useRef(null)
  // Sürüklerken ve yazarken bütün sayfa taslak dünyayı gösterir: sütun, toplam ve defter birlikte oynar
  const live = useMemo(() => { if (!edit?.value) return w; const key = `${edit.month}|${edit.family}`, had = w.ledger(unit).find((m) => m.key === edit.month).cells[edit.q]; if (!had.edit && Math.abs(edit.value / had.value - 1) < 0.0006) return w; return worldOf({ ...w.what, cells: { ...w.what.cells, [key]: { ...(w.what.cells[key] ?? { why: "" }), k: Math.min(3, Math.max(0.2, w.factorFor(edit.month, edit.family, edit.value, unit))) } } }) }, [w, edit?.month, edit?.family, edit?.value, unit]) // eslint-disable-line
  const rows = live.ledger(unit), t = live.sums({}, unit, 12), months = rows.map((m) => m.key), asked = months.includes(query.ay) ? query.ay : null, on = asked ?? (phone ? months.find((k) => !s.locks[k]) ?? months[0] : null)
  const dry = useDry(months, s.locks), pick = (ay) => go("plan", { ...query, ay: ay ?? undefined }, { replace: true })
  const over = (m, q) => setHover((h) => (h[0] === m && h[1] === q ? h : [m, q]))

  // ── Hücre ──
  const home = (m, q) => refocus(`.pl-cell[data-c="${m}|${q}"]`)
  const closed = (key) => toast("Ay kilitli", { action: { label: "Kilidi aç", run: () => toast("Kilit açıldı", { undo: toggleLock(key) }) } })
  const open = (m, q, el, typed) => { const key = months[m]; if (s.locks[key]) { closed(key); return } const c = w.ledger(unit)[m].cells[q]; setEdit({ m, q, month: key, family: FAMILIES[q], value: c.value, el: { current: el }, typed, pop: true, why: c.edit?.why ?? last.current }) }
  const grab = {
    start: (m, q) => { const c = w.ledger(unit)[m].cells[q]; grabbed.current = { m, q, month: months[m], family: FAMILIES[q], c, raf: 0 } },
    move: (r) => { const g = grabbed.current; if (!g) return; const v = g.c.value + r * g.c.target, near = Math.abs(v / g.c.target - 1) < 0.005; g.value = near ? g.c.target : v; cancelAnimationFrame(g.raf); g.raf = requestAnimationFrame(() => setEdit({ m: g.m, q: g.q, month: g.month, family: g.family, value: g.value })) },
    end: (el) => { const g = grabbed.current; grabbed.current = null; if (!g?.value) return; cancelAnimationFrame(g.raf); setEdit({ m: g.m, q: g.q, month: g.month, family: g.family, value: g.value, el: { current: el }, pop: true, why: g.c.edit?.why ?? last.current }) },
    cancel: () => { grabbed.current = null; setEdit(null) },
  }
  const apply = (why) => { const e = edit; setEdit(null); if (!e) return; home(e.m, e.q); const c = w.ledger(unit)[e.m].cells[e.q]; if (!e.value || (Math.abs(e.value / c.value - 1) < 0.0006 && (c.edit?.why ?? why) === why)) return; last.current = why; const undo = editCell(e.month, e.family, w.factorFor(e.month, e.family, e.value, unit), why); if (undo) toast(`${month(rows[e.m].date)} ${shortFamily(e.family)}: ${f(e.value)}`, { undo }) }
  const clear = (m, q) => { const key = months[m]; if (!w.ledger(unit)[m].cells[q].edit) return; if (s.locks[key]) { closed(key); return } setEdit(null); home(m, q); toast("Sisteme döndü", { undo: clearCell(key, FAMILIES[q]) }) }
  const lock = (key) => toast(s.locks[key] ? "Kilit açıldı" : "Ay kilitlendi", { undo: toggleLock(key) })
  const find = (key, family) => { if (phone) pick(key); setTimeout(() => document.querySelector(`[data-light="ay-${key}-${slug(family)}"]`)?.focus(), 60) }
  useKeys({
    escape: () => { if (edit) { if (edit.pop) home(edit.m, edit.q); grab.cancel(); return undefined } if (!asked || query.mercek) return false; pick(null); return undefined },
    "mod+z": (e) => { if (e.target.closest?.("input")) return false; const l = store.undo(); if (l) toast(`${l} geri alındı`); return undefined },
  })

  const edited = edit?.pop && w.ledger(unit)[edit.m].cells[edit.q], why = [...live.families(unit, 12)].map((q) => ({ label: q.family, v: q.value, text: f(q.value), op: "+", tone: q.gap < 0 ? "var(--ty-ink-3)" : "var(--ty-light)" }))
  return (
    <div className="pl">
      <Stage className="pl-stage" height={phone ? "19rem" : "max(19rem, calc(100dvh - 12.5rem - 9 * var(--pl-row)))"}>
        <Columns rows={rows} haze={hazeOf(w, unit)} dry={dry} on={on ? months.indexOf(on) : null} hover={edit ? edit.m : hover[0]} family={edit ? edit.q : hover[1] ?? -1} onPick={(i) => pick(months[i] === asked && !phone ? null : months[i])} onHover={over} format={f} phone={phone} still={!!edit} />
        <Hero sub={<><b className="pl-gap" data-down={t.gap < 0 || undefined}>{t.gap > 0 ? "+" : ""}{f(t.gap)}</b><span>hedefe</span><Edits rows={rows} unit={unit} onFind={find} /></>}>
          <Why rows={[...why, { label: "Plan", text: f(t.mid), total: true }]} source="Gerçekleşen, tahmin ve düzeltme"><Num className="ty-big" v={t.mid} {...numOf(unit, t.mid)} still={!!edit} /></Why>
        </Hero>
        {!phone && <div className="ty-hero-side"><Chain /></div>}
      </Stage>
      {phone && <div className="pl-map" onPointerDown={(e) => { const b = e.currentTarget.getBoundingClientRect(); pick(months[Math.min(11, Math.max(0, Math.floor(((e.clientX - b.left) / b.width) * 12)))]) }}><Relief bare draft={!!edit} gaps={FAMILIES.map((_, q) => rows.map((m) => m.cells[q].value / m.cells[q].target - 1))} dry={dry} /><i style={{ left: `${(months.indexOf(on) / 12) * 100}%` }} /></div>}
      {phone && <div className="pl-chain-row"><Chain phone /></div>}
      <div className="pl-sheet"><Book rows={rows} unit={unit} locks={s.locks} dry={dry} on={on} live={edit ? [edit.m, edit.q] : null} phone={phone} onMonth={pick} onLock={lock} onHover={over} grab={grab} open={open} onClear={clear} /></div>
      <Dock flow>
        <Segmented label="Birim" value={unit} onChange={(u) => { setEdit(null); view.set({ unit: u }) }} options={[{ id: "lira", label: "₺" }, { id: "ton", label: "ton" }]} /><hr />
        {s.byCalendar ? <Button kind="ghost" icon={CalendarSyncIcon} lit aria-pressed tip="Hedef bu yılın bayramlarında" onClick={() => toast("Hedef eski takvimde", { undo: followCalendar(false) })}>{phone ? "Takvim" : "Takvime uydu"}</Button>
          : <Button kind="light" size="sm" tip="Hedefi bu yılın bayramlarına dağıt" onClick={() => toast("Hedef takvime uydu", { undo: followCalendar() })}><Orb size={16} follow={false} />{phone ? "Takvim" : "Takvime uydur"}</Button>}<hr />
        <Button kind="ghost" icon={FileExportIcon} tip={phone ? undefined : "Excel indir"} aria-label="Planı Excel olarak indir" onClick={exportPlan}>{!phone && "XLSX"}</Button>
      </Dock>
      {edited && <EditPop key={`${edit.m}|${edit.q}`} el={edit.el} title={`${month(rows[edit.m].date, true)}, ${shortFamily(edit.family).toLocaleLowerCase("tr")}`} unit={unit} cell={edited} value={edit.value ?? edited.value} typed={edit.typed} why={edit.why} onValue={(value) => setEdit((e) => e && { ...e, value })} onApply={apply} onCancel={() => { setEdit(null); home(edit.m, edit.q) }} onReset={() => clear(edit.m, edit.q)} />}
    </div>
  )
}

/** Sütunlar: defterin sütunlarıyla aynı hizada */
function Columns({ rows: raw, haze, dry, on, hover, family, onPick, onHover, format, phone, still }) {
  const [ref, { w, h }] = useSize(), cv = useRef(null), [theme] = useTheme(), reveal = useReveal(1250, w > 0 ? 1 : 0), rem = 16, gut = phone ? 12 : 30 + 6.25 * rem, end = phone ? 12 : 30 + 5 * rem, step = (w - gut - end) / 12, base = h - (phone ? 26 : 2), top = phone ? 138 : 164
  // Hedef değişince tel yerine yaylanır
  const year = raw.reduce((a, m) => a + (m.target ?? 0), 0) || 1, wire = useSpring(raw.map((m) => (m.target ?? 0) / year), { stiffness: 150, damping: 20 }), rows = raw.map((m, i) => ({ ...m, aim: m.target == null ? null : wire[i] * year }))
  const roof = Math.max(...rows.map((m) => Math.max(m.target ?? 0, m.value * 1.03))), held = useRef(roof); if (!still) held.current = roof
  const y = linear([0, Math.max(held.current, roof)], [base, top]), x = (i) => gut + i * step
  useEffect(() => {
    const el = cv.current; if (!el || !w) return; const dpr = Math.min(2, devicePixelRatio || 1), W = Math.round(w * dpr), H = Math.round(h * dpr); if (el.width !== W || el.height !== H) { el.width = W; el.height = H }
    const g = el.getContext("2d"); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h); paintCols({ g, w, h, x, step, y, base, top, dark: theme === "dark", c: paletteOf(el, theme), reveal }, rows, haze, { dry, family, on, hover })
  })
  useEffect(() => { const off = rows.map((m, i) => lightTarget(`ay-${m.key}`, () => { const r = ref.current?.getBoundingClientRect(); if (!r?.width) return null; const a = y(Math.max(m.value, m.target)) - 12; return { left: r.left + x(i) + 2, top: r.top + a, width: step - 4, height: base - a + (phone ? 20 : 46) } })); return () => off.forEach((q) => q()) })
  return (
    <div ref={ref} className="pl-cols" onPointerLeave={() => onHover(null, null)}>
      <canvas ref={cv} />
      {w > 0 && rows.map((m, i) => { const g = m.value / m.target - 1, show = reveal > 0.9 && (phone ? on === i : Math.abs(g) > 0.03 || on === i || hover === i); return (
        <button key={m.key} type="button" tabIndex={phone ? 0 : -1} aria-label={month(m.date, true)} aria-pressed={on === i} style={{ left: x(i), width: step, top: top - 24, height: h - top + 24 }} onClick={() => onPick(i)} onPointerEnter={() => onHover(i, null)}>
          <b data-show={show || undefined} style={{ bottom: base - y(Math.max(m.value, m.target)) + (phone ? 26 : 2) + 10 }}>{phone ? <Delta v={g} /> : <><Delta v={g} /></>}</b>
          {phone && <span>{month(m.date).slice(0, 1)}</span>}
        </button>) })}
    </div>
  )
}
