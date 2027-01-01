// Süre sarmalı: bir tur geminin izinli süresi. Küre elle tutulur: çevirince zaman yürür, sahnedeki gemiler de birlikte gider.
import { useEffect, useRef, useState } from "react"
import { clamp, money, Num, NowOrb, useReveal, useSpring } from "@tyro/ui"
import { useTheme } from "@/hooks/useTheme"
import { laytime } from "@/lib/fixtures/fleet"
import { moment } from "../state/view.js"
import { fmtDay, fmtSpan, fmtTime, HOUR } from "../state/time.js"
import { tx } from "../state/words.js"
import { drawCoil, spiral } from "./coil.js"

const SIZE = 224
const usd = (v) => money(v, "USD")
/** Geminin süresi t anında kaçıncı turda */
export const turnAt = (c, t) => (t <= c.start ? 0 : laytime(c, t).usedH / c.allowedH)
const timeAt = (c, u) => c.start + (u > 0 ? u * c.allowedH + c.except : 0) * HOUR

/** Ortadaki tek rakam: yanan para, kalan saat ya da artan süre */
function core(ship, t) {
  const c = ship.clock, set = t != null, l = set ? laytime(c, Math.min(t, ship.costEnd)) : null
  const by = set ? tx(`${fmtDay(t)} günü`, `by ${fmtDay(t)}`) : null
  if (set ? l.overH > 0 : ship.risk.soFar > 0) return { v: set ? l.usd : ship.risk.soFar, cur: true, sub: by ?? tx("bugüne dek", "so far"), tone: "bad" }
  if (ship.stage === "done") return ship.risk.settled ? { v: ship.risk.settled, cur: true, sub: tx("kapandı", "settled"), tone: "bad" } : { v: ship.despatch?.usd ?? 0, cur: true, sub: tx("kazanıldı", "earned"), tone: "good" }
  const arrived = ship.notice <= (t ?? c.notice + (ship.stage === "wait" || ship.stage === "berth" ? 0 : -1))
  if (arrived && (set || ship.risk.toCome > 0)) return { text: fmtSpan((set ? c.due - Math.max(t, c.start) : c.leftH * HOUR)), sub: tx("kaldı", "left"), tone: ship.risk.toCome > 0 ? "warn" : "ink" }
  if (ship.stage === "berth" && ship.despatch) return { v: ship.despatch.usd, cur: true, sub: "despatch", tone: "good" }
  return c.planSavedH > 0 ? { text: fmtSpan(c.planSavedH * HOUR), sub: tx("artıyor", "to spare"), tone: "good" } : { v: ship.risk.total, cur: true, sub: tx("riskte", "at risk"), tone: "bad" }
}

/** ship: gösterilen (deneme de olabilir) · base: denemeden önceki gemi */
export function Coil({ ship, base, now }) {
  const c = ship.clock, at = moment.use((m) => m.at)
  const { theme } = useTheme(), dark = theme === "dark"
  const canvas = useRef(null), box = useRef(null), grip = useRef(null)
  const grow = useReveal(1100, base.id)
  // Tema değişince renkler kök öğeye bir kare sonra yazılır
  const [paint, repaint] = useState(0)
  useEffect(() => { const id = requestAnimationFrame(() => repaint((n) => n + 1)); return () => cancelAnimationFrame(id) }, [theme])
  const arrived = ship.notice <= now
  const end = Math.min(now, ship.costEnd)
  const past = arrived ? turnAt(c, end) : 0
  const plan = useSpring(turnAt(c, ship.costEnd), { stiffness: 120, damping: 20 })
  const ghost = base !== ship ? turnAt(base.clock, base.costEnd) : 0
  const u = clamp(at == null ? past : turnAt(c, at), 0, Math.max(past, plan))

  useEffect(() => {
    const el = canvas.current, g = el.getContext("2d"), d = Math.min(3, devicePixelRatio || 1)
    if (el.width !== SIZE * d) { el.width = SIZE * d; el.height = SIZE * d }
    g.setTransform(d, 0, 0, d, 0, 0)
    const css = getComputedStyle(document.querySelector(".th-home") ?? el), v = (n) => css.getPropertyValue(n).trim()
    drawCoil(g, SIZE, { past, plan, ghost, allowedDays: c.allowedH / 24 }, { ink: v("--ty-ink"), soft: v("--ty-ink-3"), line: v("--ty-ink-4"), light: v("--ty-light"), hi: v("--ty-light-hi"), good: v("--ty-good") }, dark, grow)
  }, [past, plan, ghost, c, dark, grow, paint])

  const s = spiral(SIZE, Math.max(plan, ghost, past))
  const [ox, oy] = s.at(u * grow)
  const put = (v) => { const t = timeAt(c, clamp(v, 0, plan)); moment.set({ at: Math.abs(t - now) < 3 * HOUR ? null : Math.round(t / HOUR) * HOUR }) }
  const angle = (e) => { const r = box.current.getBoundingClientRect(), k = SIZE / r.width, x = (e.clientX - r.left) * k - s.c, y = (e.clientY - r.top) * k - s.c; return { a: (Math.atan2(y, x) / (Math.PI * 2) + 1.25) % 1, r: Math.hypot(x, y) } }
  const down = (e) => {
    const p = angle(e)
    if (p.r < s.r(Math.max(plan, 1)) - 12) return
    e.currentTarget.setPointerCapture(e.pointerId)
    // Kürenin yakınındaysa o turda kalır; değilse basılan halkanın turu
    const near = Math.hypot((p.r * Math.cos((p.a - 0.25) * 2 * Math.PI)) - (ox - s.c), (p.r * Math.sin((p.a - 0.25) * 2 * Math.PI)) - (oy - s.c)) < 20
    const k = near ? Math.round(u - p.a) : clamp(Math.round((s.R - p.r) / s.gap - p.a), 0, Math.floor(plan))
    grip.current = p.a + k
    if (!near) put(grip.current)
  }
  const move = (e) => {
    if (grip.current == null) return
    const { a } = angle(e), last = grip.current
    grip.current = clamp(a + Math.round(last - a), -0.2, plan + 0.2)
    put(grip.current)
  }
  const up = () => { grip.current = null }
  const key = (e) => {
    const d = { ArrowRight: 6, ArrowUp: 6, ArrowLeft: -6, ArrowDown: -6, PageUp: 24, PageDown: -24 }[e.key], t = at ?? now
    if (e.key === "Home") moment.set({ at: null })
    else if (d) { const n = clamp(t + d * HOUR, c.start, ship.costEnd); moment.set({ at: Math.abs(n - now) < 3 * HOUR ? null : n }) } else return
    e.preventDefault()
  }
  const k = core(ship, at)
  return (
    <div ref={box} className="th-coil" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
      <canvas ref={canvas} aria-hidden="true" />
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="th-coil-orb">
        {at != null && <circle cx={s.at(past)[0]} cy={s.at(past)[1]} r="4" fill="var(--ty-raise)" stroke="var(--ty-ink)" strokeWidth="1.5" />}
        <g role="slider" tabIndex={0} aria-label={tx("İzinli süre", "Laytime")} aria-valuemin={0} aria-valuemax={Math.round(c.planUsedH)} aria-valuenow={Math.round(u * c.allowedH)} aria-valuetext={`${fmtTime(at ?? now)}, ${k.text ?? usd(k.v)} ${k.sub}`} onKeyDown={key}>
          <circle cx={ox} cy={oy} r="17" fill="transparent" /><NowOrb x={ox} y={oy} r={9.5} />
        </g>
      </svg>
      <div className="th-core" data-tone={k.tone} data-tip={tx(`Bir tur izinli süresidir, ${fmtSpan(c.allowedH * HOUR)}`, `One turn is her allowance, ${fmtSpan(c.allowedH * HOUR)}`)}>
        <b>{k.text ? <Span text={k.text} /> : <Num v={k.v} kind="money" cur="USD" still={at != null} />}</b>
        <span>{k.sub}</span>
      </div>
    </div>
  )
}
const Span = ({ text }) => { const [n, u] = text.split(" "); return <span className="ty-num">{n}<small>{u}</small></span> }
