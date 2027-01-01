// The Watch: zaman × yol. Deniz kâğıttan kesilmiş, seferler mürekkep; bekleyen gemi yanar ve alevi para kadar kalındır.
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react"
import { Empty, hideTip, lightTarget, money, Orb, showTip, tipBox, toast, useCalm, useKeys, usePhone, useSize } from "@tyro/ui"
import { useTheme } from "@/hooks/useTheme"
import { rowsOf, useWatch } from "../state/model.js"
import { decisions, moveBerth } from "../state/decisions.js"
import { moment, view } from "../state/view.js"
import { posAt } from "../state/track.js"
import { DAY, fmtClock, fmtDayLong, fmtSpan, fmtTime, HOUR } from "../state/time.js"
import { tx } from "../state/words.js"
import { createScene } from "./scene.js"
import { phoneGroups, phoneRow } from "./layout.js"
import { Ships } from "./Ships.jsx"
import { Knobs } from "./Knobs.jsx"
import "./watch.css"

const usd = (v) => money(v, "USD"), clamp = (v, a, b) => Math.min(b, Math.max(a, v))

/** open: açık geminin kimliği · onOpen(id | null) */
export function Watch({ open, onOpen }) {
  const w = useWatch(), v = view.use(), at = moment.use((m) => m.at), hover = moment.use((m) => m.hover)
  const phone = usePhone(), calm = useCalm(), { theme } = useTheme(), [box, size] = useSize()
  const cv = useRef(null), scene = useRef(null), dom = useRef({}), drag = useRef(null)
  const [ride, setRide] = useState(null), [trial, setTrial] = useState(null) // trial: rıhtım denemesi { port, ids }
  const shown = useMemo(() => (trial ? { ...w, ships: w.whatIf({ berth: { ...decisions.get().berth, [trial.port]: trial.ids } }) } : w), [w, trial])
  const groups = useMemo(() => rowsOf(shown, v), [shown, v])
  const ghosts = useMemo(() => new Map(w.ships.map((s) => [s.id, s])), [w])
  const list = useMemo(() => phoneGroups(groups.map((g) => ({ ...g, label: null })), w.needs).flatMap((g) => g.ships), [groups, w.needs])
  const knobs = useMemo(() => list.filter((s) => s.stage === "wait" && s.line?.of > 1).map((s) => s.id), [list])
  const pad = useMemo(() => (phone ? { left: 0, right: 0 } : { left: v.group === "port" ? 118 : 24, right: open ? Math.min(430, size.w * 0.42) : 72 }), [phone, v.group, !!open, size.w]) // eslint-disable-line
  const tall = phone ? 158 + 60 + phoneGroups(groups, w.needs).reduce((a, g) => a + phoneRow(g), 0) : null

  useEffect(() => {
    const place = ({ orb, when, knobs: ks, show }) => {
      const d = dom.current, put = (el, x, y) => { if (el) el.style.transform = `translate(${x}px, ${y}px)` }
      put(d.orb, orb.x, orb.y); put(d.when, clamp(when?.x ?? 0, 60, (box.current?.clientWidth ?? 1e5) - 60), when?.y ?? 0)
      for (const k of ks) { put(d[k.id], k.x, k.y); if (d[k.id]) d[k.id].style.opacity = show }
    }
    const s = createScene(cv.current, place); scene.current = s
    document.fonts?.ready.then(() => s.repaint())
    return () => { s.destroy(); scene.current = null }
  }, [])
  useLayoutEffect(() => {
    scene.current?.set({ w: size.w, h: size.h, dpr: Math.min(2, devicePixelRatio || 1), dark: theme === "dark", groups, ghosts, needs: w.needs, span: w.span, now: w.now, at, hover, ride, open, weeks: v.weeks, phone, calm, pad, knobs })
  }, [size, theme, groups, ghosts, w, at, hover, ride, open, v.weeks, phone, calm, pad, knobs])

  const local = (r) => { const b = box.current?.getBoundingClientRect(); return r && b?.width ? { ...r, left: b.left + r.left, top: b.top + r.top } : null }
  useEffect(() => { const off = w.ships.map((s) => lightTarget(`ship:${s.id}`, () => local(scene.current?.rect(s.id)))); return () => off.forEach((f) => f()) }, [w.ships]) // eslint-disable-line
  useEffect(() => () => hideTip(), [])

  /** Çizginin o anı: tarih, yer, hız, para */
  const tell = useCallback((id, t, px, py) => {
    const s = shown.byId[id] ?? w.byId[id], b = box.current.getBoundingClientRect()
    if (!s) return
    const p = posAt(s.segs, t, s.knots), c = s.clock, need = s.handled ? null : s.needs[0]
    const rows = [[fmtDayLong(t), fmtClock(t)], [p.place, p.knots ? `${p.knots} kn` : ""]]
    // Süre o ana göre yazılır: yanan para boşaltma bitince son hâlinde kalır, kalan süre yalnız gerçekten kaldıysa
    if (c && s.stage !== "done" && t >= s.notice) {
      const burnt = Math.min(t, s.doneAt) - c.due
      if (burnt > 0) rows.push([tx("Demuraj", "Demurrage"), usd((burnt / DAY) * c.rate), "var(--ty-bad)"])
      else if (t < s.doneAt) rows.push([tx("Kalan süre", "Laytime left"), fmtSpan(burnt), "var(--ty-warn)"])
    }
    // Süre işinin şimdiki hâli o anın yanına yazılmaz: aynı ipucunda iki ayrı an çelişir
    if (need && !["demurrage", "clock"].includes(need.kind)) rows.push([need.text, "", "var(--ty-light)"])
    showTip(b.left + px, b.top + py, tipBox(s.label, rows))
  }, [shown, w])

  const spot = (e) => { const b = box.current.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top] }
  const scrub = (px) => { const t = clamp(scene.current.timeAt(px), w.span.from, w.span.to), k = Math.round(t / HOUR) * HOUR; moment.set({ at: Math.abs(k - w.now) < DAY / 3 ? null : k }) }
  const down = (e) => { if (e.button || e.target.closest(".th-knob, .th-when")) return; const [x, y] = spot(e); drag.current = { x, y, on: false } }
  const move = (e) => {
    const [x, y] = spot(e), d = drag.current
    if (e.target.closest?.(".th-knob, .th-when") && !d) return
    if (d && !d.on && Math.abs(x - d.x) > (e.pointerType === "touch" ? 9 : 5)) { d.on = true; box.current.setPointerCapture(e.pointerId); hideTip(); setRide(null); moment.set({ hover: null }); box.current.dataset.drag = "" }
    if (d?.on) { scrub(x); return }
    if (e.pointerType === "touch") return
    const f = scene.current?.hit(x, y)
    if (!f) { if (hover) { moment.set({ hover: null }); setRide(null); hideTip() } return }
    if (f.id !== hover) moment.set({ hover: f.id })
    const s = w.byId[f.id], t = clamp(f.t, s.t0, s.t1)
    setRide(f.name ? null : t)
    const px = scene.current.xAt(t)
    tell(f.id, t, f.name ? x : px, f.name ? y - 14 : scene.current.yOf(f.id, t) - 46)
  }
  const up = (e) => {
    const d = drag.current; drag.current = null; delete box.current.dataset.drag
    if (!d || d.on || phone || e.type === "pointercancel") return
    const f = scene.current?.hit(d.x, d.y, e.pointerType === "touch" ? 20 : 12)
    if (f) { hideTip(); onOpen(f.id) } else if (open) onOpen(null)
  }
  const leave = () => { if (!drag.current?.on) { if (hover) moment.set({ hover: null }); setRide(null); hideTip() } }
  const day = (n) => moment.set((m) => { const t = clamp((m.at ?? w.now) + n * DAY, w.span.from, w.span.to); return { ...m, at: Math.abs(t - w.now) < DAY / 3 ? null : t } })
  useKeys({ escape: () => { if (open || at == null || document.querySelector(".ty-lit, .ty-pop, .ty-ask")) return false; moment.set({ at: null }); return true } })

  const swap = (s, ids) => { const undo = moveBerth(s.to, ids, s); toast(ids[0] === s.id ? tx(`${s.label} ilk sırada`, `${s.label} berths first`) : tx("Rıhtım sırası değişti", "Berth line changed"), { undo }) }
  return (
    <div ref={box} className="th-watch" data-phone={phone || undefined} style={tall ? { height: tall } : undefined} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onPointerLeave={leave}>
      <canvas ref={cv} className="th-sea" aria-hidden="true" onDoubleClick={() => moment.set({ at: null })} />
      <span ref={(el) => { dom.current.orb = el }} className="th-now" aria-hidden="true"><Orb size={phone ? 34 : 44} shadow /></span>
      <button ref={(el) => { dom.current.when = el }} type="button" className="th-when" hidden={at == null} data-tip={tx("Şimdiye dön", "Back to now")} data-tip-k="Esc" onClick={() => moment.set({ at: null })}>{at != null && fmtTime(at)}</button>
      <Knobs ids={knobs} byId={w.byId} shown={shown} dom={dom} scene={scene} trial={trial} onTry={setTrial} onDone={swap} phone={phone} />
      <Ships list={list} groups={phone ? phoneGroups(groups, w.needs) : null} open={open} at={at ?? w.now} onOpen={onOpen} onDay={day} onFocus={(id) => { setRide(null); moment.set({ hover: id }) }} />
      {!list.length && <div className="th-none"><Empty>{tx("Riskte gemi yok.", "Nothing at risk.")}</Empty></div>}
    </div>
  )
}
