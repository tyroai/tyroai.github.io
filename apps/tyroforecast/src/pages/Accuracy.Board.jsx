// Tahta: altta bir kez çizilen hasır, üstte oklar. Ok tutulup yatayda çekilir; düzeltilen ok yerinden çıkar, yeniden atılır.
import { useEffect, useMemo, useRef, useState } from "react"
import { Orb, clamp, hideTip, isCalm, lightTarget, pct, showTip, tipBox, useReveal, useSize, useTheme } from "@tyro/ui"
import { signed } from "../state/index.js"
import { paletteOf } from "../ufuk/paint.js"
import { lengthOf, paintArrow, paintBoard, paintHoles, paintPath, settle, spotOf } from "./Accuracy.board.js"

const near = (px, py, a, L) => { const dx = -0.42 * L, dy = -0.72 * L, t = clamp(((px - a.px) * dx + (py - a.py) * dy) / (dx * dx + dy * dy), 0, 1); return Math.hypot(px - a.px - dx * t, py - a.py - dy * t) }

/** arrows: [{ code, name, isabet, sapma, up, value, tone: "sade" | "isik" | "duzgun", after?: {isabet, sapma}, holes?: [{isabet, sapma}] }] */
export function Board({ arrows, on, lit, onPick, onHover, pull, still, phone, notes, round }) {
  const [ref, { w, h }] = useSize(), base = useRef(null), top = useRef(null), [theme] = useTheme(), dark = theme === "dark", reveal = useReveal(900, w > 0 ? 1 : 0), [hover, setHover] = useState(null), drag = useRef(null), [, tick] = useState(0)
  const R = phone ? Math.min(w * 0.4, h * 0.32) : Math.min(h * 0.415, w * 0.235), cx = phone ? w / 2 : w * 0.475, cy = phone ? h - R * 1.07 - 22 : h / 2 - 4, L = lengthOf(R), big = Math.max(...arrows.map((a) => a.value))
  const placed = useMemo(() => (R > 0 ? settle(arrows.map((a) => ({ ...a, u: spotOf(a) })), R, phone ? 11 : 15).map((a) => ({ ...a, px: cx + a.px, py: cy + a.py, size: Math.sqrt(a.value / big), lean: ((parseInt(a.code, 10) / 10) % 7) / 3.5 - 1 })) : []), [arrows, R, cx, cy, phone, big])

  // Uçuş: ilk gelişte sırayla saplanır, düzeltilince yeniden atılır, sınav değişince kayar
  const fly = useRef(new Map()), seen = useRef({ round, R })
  useEffect(() => {
    const now = performance.now(), slide = seen.current.round !== round, jump = seen.current.R !== R || still || isCalm(); seen.current = { round, R }
    placed.forEach((a, i) => { const f = fly.current.get(a.code); if (!f) fly.current.set(a.code, { x: a.px, y: a.py, fx: a.px, fy: a.py, t0: now + (isCalm() ? -9e3 : 110 + i * 27), ms: 400, shot: true }); else if (Math.hypot(f.x - a.px, f.y - a.py) > 0.5) fly.current.set(a.code, { x: a.px, y: a.py, fx: f.x, fy: f.y, t0: jump ? now - 9e3 : now, ms: slide || Math.hypot(f.x - a.px, f.y - a.py) < 14 ? 520 : 760, shot: !slide && Math.hypot(f.x - a.px, f.y - a.py) >= 14 }) })
    let id; const loop = (t) => { tick((n) => n + 1); if ([...fly.current.values()].some((f) => t < f.t0 + f.ms)) id = requestAnimationFrame(loop) }
    id = requestAnimationFrame(loop); return () => cancelAnimationFrame(id)
  }, [placed]) // eslint-disable-line
  const at = (a) => { const f = fly.current.get(a.code), p = f ? clamp((performance.now() - f.t0) / f.ms, 0, 1) : 0, e = 1 - (1 - p) ** 3; if (!f) return { x: a.px, y: a.py, p: 0 }; return f.shot && f.fx !== f.x && p < 0.3 ? { x: f.fx, y: f.fy, p: 1 - p / 0.3 } : f.shot ? { x: f.x, y: f.y, p: f.fx !== f.x ? (p - 0.3) / 0.7 : p } : { x: f.fx + (f.x - f.fx) * e, y: f.fy + (f.y - f.fy) * e, p: 1 } }

  const fit = (el) => { const dpr = Math.min(2, devicePixelRatio || 1), W = Math.round(w * dpr), H = Math.round(h * dpr); if (el.width !== W || el.height !== H) { el.width = W; el.height = H } const g = el.getContext("2d"); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h); return g }
  useEffect(() => { if (base.current && R > 20) paintBoard({ g: fit(base.current), w, h, cx, cy, R, dark, c: paletteOf(base.current, theme), reveal: 1 }) }, [w, h, R, cx, cy, theme]) // eslint-disable-line
  const focus = drag.current?.go ? drag.current.code : hover ?? on, put = (q) => { const [x, y] = spotOf(q); return [cx + x * R, cy + y * R] }
  useEffect(() => {
    const el = top.current; if (!el || R < 20) return; const g = fit(el), c = paletteOf(el, theme), s = { g, R, cx, cy, dark, c }
    const TONE = { sade: dark ? ["#b9a98f", "#5f564b", "#f3e6cf"] : ["#b9b9c4", "#83838f", "#0f0f16"], isik: [c.hi, c.light, c.core, 1], duzgun: dark ? ["#8d8d9b", "#5c5c69", c.hi] : ["#b9b9c4", "#83838f", c.light] }
    const list = [...placed].sort((a, b) => (a.code === focus) - (b.code === focus) || a.py - b.py), me = placed.find((a) => a.code === focus)
    // Notlara giden ince teller
    for (const n of notes ?? []) { const a = placed.find((q) => q.code === n.code); if (!a || reveal < 1) continue; const { x, y } = at(a), quiet = focus && focus !== n.code; g.strokeStyle = c.light; g.globalAlpha = quiet ? 0.15 : 0.5; g.lineWidth = 1; const ex = n.x - 12; g.beginPath(); g.moveTo(x + 7, y); g.bezierCurveTo(x + (ex - x) * 0.45, y, ex - (ex - x) * 0.35, n.y, ex, n.y); g.stroke(); g.globalAlpha = 1 }
    if (me?.holes && !drag.current?.go) paintHoles(s, me.holes.map(put), round)
    for (const a of list) { const q = at(a); if (q.p > 0) paintArrow(s, { ...q, size: a.size, lean: a.lean, tone: TONE[a.tone], on: a.code === focus, dim: (focus && a.code !== focus && (on || drag.current?.go)) || (lit && !lit(a) && a.code !== focus) }) }
    if (me?.after && !drag.current?.go) { const q = at(me); paintPath(s, [q.x, q.y], put(me.after)) }
  })
  useEffect(() => { const off = placed.map((a) => lightTarget(`ok-${a.code}`, () => { const r = ref.current?.getBoundingClientRect(); return r?.width ? { left: r.left + a.px - 0.42 * L - 12, top: r.top + a.py - 0.72 * L - 12, width: 0.42 * L + 26, height: 0.72 * L + 26 } : null })); return () => off.forEach((f) => f()) })

  const spot = (e) => { const r = ref.current.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] }
  const find = (e) => { const [x, y] = spot(e); let best = null, d = e.pointerType === "touch" ? 24 : 13; for (const a of placed) { const q = near(x, y, a, L) + (a.code === on ? -3 : 0); if (q < d) { d = q; best = a } } return best }
  const over = (a) => { if ((a?.code ?? null) === hover) return; setHover(a?.code ?? null); onHover?.(a?.code ?? null); if (!a || a.code === on) hideTip(); else { const r = ref.current.getBoundingClientRect(); showTip(r.left + a.px - 0.2 * L, r.top + a.py - 0.8 * L, tipBox(a.name, [["İsabet", pct(a.isabet, 1)], ["Yanlılık", signed(a.sapma)]])) } }
  useEffect(() => () => hideTip(), [])
  const move = (e) => { const d = drag.current; if (!d) { if (e.pointerType !== "touch") over(find(e)); return } const [x] = spot(e); if (!d.go) { if (Math.abs(x - d.x) < 5 || !pull) return; d.go = true; hideTip(); pull.start(d.code) } pull.move(clamp((d.px + x - d.x - cx) / R, -1, 1)) }
  const up = (e) => { const d = drag.current; drag.current = null; if (!d) return; if (d.go) { if (e.type === "pointercancel") pull.cancel(); else pull.end() } else { hideTip(); onPick(d.code) } tick((n) => n + 1) }
  return (
    <div ref={ref} className="is-board" data-grab={hover ? "" : undefined} onPointerMove={move} onPointerLeave={() => !drag.current && over(null)} onPointerUp={up} onPointerCancel={up}
      onPointerDown={(e) => { if (e.button || e.target.closest("button:not(.is-ok)")) return; const a = find(e); if (!a) { if (on && e.target.tagName === "CANVAS") onPick(null); return } e.currentTarget.setPointerCapture(e.pointerId); drag.current = { code: a.code, x: spot(e)[0], px: a.px } }}>
      <canvas ref={base} data-light="hedef" /><canvas ref={top} />
      {R > 20 && <><span className="is-eye" style={{ left: cx, top: cy }}><Orb size={phone ? 22 : Math.round(R * 0.15)} shadow /></span>
        {[["Eksik", -1, 0], ["Fazla", 1, 0], ["İyileşen", 0, -1], ["Kötüleşen", 0, 1]].map(([t, a, b]) => <span key={t} className="is-side" style={{ left: cx + a * R * (phone ? 0.9 : 0.988), top: cy + (phone && a ? 0.4 : b * 0.988) * R }}>{t}</span>)}</>}
      {placed.map((a, i) => <button key={a.code} type="button" className="is-ok" style={{ left: a.px, top: a.py }} tabIndex={on ? (on === a.code ? 0 : -1) : i === 0 ? 0 : -1} aria-pressed={on === a.code} aria-label={`${a.name}, isabet ${pct(a.isabet, 1)}, yanlılık ${signed(a.sapma)}`}
        onKeyDown={(e) => { const d = { ArrowDown: 1, ArrowUp: -1 }[e.key], s = { ArrowRight: 0.01, ArrowLeft: -0.01 }[e.key]; if (d) { e.preventDefault(); const n = placed[(i + d + placed.length) % placed.length]; onPick(n.code, true); ref.current.querySelectorAll(".is-ok")[placed.indexOf(n)].focus({ preventScroll: true }) } else if (s && pull) { e.preventDefault(); pull.nudge(a.code, s) } else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onPick(a.code) } }} />)}
    </div>
  )
}
