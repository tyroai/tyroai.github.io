// Fiyat tepesi: yatay fiyat, yükseklik ciro ya da kâr. Küre bugünkü fiyatta durur; yürüt, tepe nerede gör, bırakınca plana koy.
import { useEffect, useId, useMemo, useRef, useState } from "react"
import { Button, Delta, NowOrb, Num, Segmented, clamp, curve as path, isCalm, lightTarget, linear, pct, signedPct, useReveal, useSize } from "@tyro/ui"
import { numOf } from "../state/index.js"
import { Signed } from "../ufuk/Mini.jsx"

const HIGH = 168, LOW = -0.2, TOP = 0.3, FOOT = 26
const money = (v) => `₺${v.toLocaleString("tr-TR", { maximumFractionDigits: v < 100 ? 1 : 0 })}`

export function PriceHill({ w, sel, onApply }) {
  const c = useMemo(() => w.curve(sel), [w, sel.code, sel.region]), [by, setBy] = useState("lira"), [p, setP] = useState(0), [ref, { w: W }] = useSize(), id = useId().replace(/[^a-z0-9]/gi, ""), rise = useReveal(900, W > 0 ? 1 : 0), box = useRef(null), anim = useRef(0), held = useRef(false)
  const at = (q) => { const i = clamp(Math.floor((q - LOW) * 100 + 1e-9), 0, 49), f = clamp((q - LOW) * 100 - i, 0, 1), a = c.points[i], b = c.points[i + 1]; return { ton: a.ton + (b.ton - a.ton) * f, lira: a.lira + (b.lira - a.lira) * f, kar: a.kar + (b.kar - a.kar) * f } }
  const list = c.points.map((q) => q[by]), lo = Math.min(...list), hi = Math.max(...list), x = linear([LOW, TOP], [12, W - 12]), base = HIGH - FOOT, y = (v) => base - 16 - ((v - lo) / (hi - lo || 1)) * (base - 52) * rise, best = c.best[by].p, here = at(p), moved = Math.abs(p) >= 0.005
  const ridge = W ? path(c.points.map((q) => [x(q.p), y(q[by])])) : "", span = [Math.min(0, p), Math.max(0, p)]
  useEffect(() => () => cancelAnimationFrame(anim.current), [])
  useEffect(() => lightTarget("esneklik", () => box.current?.getBoundingClientRect()), [])
  /** Küre yamaçta yuvarlanarak gider */
  const roll = (to) => { cancelAnimationFrame(anim.current); if (isCalm()) { setP(to); return } const from = p, t0 = performance.now(), step = (t) => { const k = clamp((t - t0) / 520, 0, 1), e = 1 - (1 - k) ** 3; setP(from + (to - from) * e); if (k < 1) anim.current = requestAnimationFrame(step) }; anim.current = requestAnimationFrame(step) }
  const put = (e) => { const b = ref.current.getBoundingClientRect(), q = clamp(x.invert(e.clientX - b.left), LOW, TOP); setP(Math.abs(q) < 0.006 ? 0 : Math.abs(q - best) < 0.006 ? best : q) }
  const down = (e) => { if (e.button) return; const b = ref.current.getBoundingClientRect(); cancelAnimationFrame(anim.current); held.current = true; e.currentTarget.setPointerCapture(e.pointerId); e.currentTarget.focus({ preventScroll: true }); if (Math.abs(e.clientX - b.left - x(p)) > 26) { held.current = false; roll(Math.round(clamp(x.invert(e.clientX - b.left), LOW, TOP) * 100) / 100) } }
  const key = (e) => { const s = { ArrowRight: 0.01, ArrowUp: 0.01, ArrowLeft: -0.01, ArrowDown: -0.01, PageUp: 0.05, PageDown: -0.05 }[e.key]; if (s) { e.preventDefault(); e.stopPropagation(); cancelAnimationFrame(anim.current); setP((v) => clamp(Math.round((v + s) * 100) / 100, LOW, TOP)) } else if (e.key === "Home") { e.preventDefault(); roll(0) } else if (e.key === "End") { e.preventDefault(); roll(best) } else if (e.key === "Escape" && moved) { e.preventDefault(); e.stopPropagation(); roll(0) } else if (e.key === "Enter" && moved) { e.preventDefault(); apply() } }
  const apply = () => { onApply(Math.round(p * 1000) / 1000); roll(0) }
  const ends = W > 0 && [LOW, 0, TOP].filter((q) => q === 0 || Math.abs(x(q) - x(p)) > 46)

  return (
    <section ref={box} className="le-price" data-light="esneklik">
      <div className="le-head">
        <b className="ty-tab" data-tip={`Esneklik ${c.esneklik.toFixed(2).replace(".", ",").replace("-", "−")}: fiyat %10 artınca satış ${pct(Math.abs(1.1 ** c.esneklik - 1))} azalır`}>{money(c.price * (1 + p))}<small>/kg</small></b>
        {moved && <span className="le-step">{signedPct(p, 0)}</span>}
        {moved && <Button size="sm" kind="soft" onClick={apply}>{p > 0 ? "Zam koy" : "İndirim koy"}</Button>}
        <span className="ty-gap" />
        <Segmented size="sm" label="Ölçü" value={by} onChange={setBy} options={[{ id: "lira", label: "Ciro" }, { id: "kar", label: "Kâr" }]} />
      </div>
      <div ref={ref} className="le-hill" role="slider" tabIndex={0} aria-label="Fiyat" aria-valuemin={-20} aria-valuemax={30} aria-valuenow={Math.round(p * 100)} aria-valuetext={`${money(c.price * (1 + p))}, ${signedPct(p, 0)}`} style={{ height: HIGH }} onPointerDown={down} onPointerMove={(e) => { if (held.current) put(e) }} onPointerUp={() => { held.current = false }} onPointerCancel={() => { held.current = false }} onKeyDown={key} onDoubleClick={() => roll(0)}>
        {W > 0 && (
          <svg width={W} height={HIGH} aria-hidden="true">
            <defs>
              <linearGradient id={`${id}a`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--ty-ink)" stopOpacity=".3" /><stop offset=".55" stopColor="var(--ty-ink)" stopOpacity=".1" /><stop offset="1" stopColor="var(--ty-ink)" stopOpacity="0" /></linearGradient>
              <linearGradient id={`${id}b`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--ty-light)" stopOpacity=".95" /><stop offset=".6" stopColor="var(--ty-light-hi)" stopOpacity=".5" /><stop offset="1" stopColor="var(--ty-light-hi)" stopOpacity="0" /></linearGradient>
              <radialGradient id={`${id}c`}><stop offset="0" stopColor="var(--ty-light-hi)" stopOpacity=".8" /><stop offset="1" stopColor="var(--ty-light-hi)" stopOpacity="0" /></radialGradient>
              <clipPath id={id}><rect x={x(span[0])} width={Math.max(0, x(span[1]) - x(span[0]))} height={HIGH} /></clipPath>
            </defs>
            <circle cx={x(best)} cy={y(at(best)[by])} r="46" fill={`url(#${id}c)`} opacity={0.35 + 0.65 * clamp(1 - Math.abs(p - best) / 0.12, 0, 1)} />
            <path d={`${ridge}L${W - 12} ${base}L12 ${base}Z`} fill={`url(#${id}a)`} />
            <path d={`${ridge}L${W - 12} ${base}L12 ${base}Z`} fill={`url(#${id}b)`} clipPath={`url(#${id})`} />
            <path d={ridge} fill="none" stroke="var(--ty-ink)" strokeWidth="1.6" strokeLinecap="round" /><path d={ridge} fill="none" stroke="var(--ty-light)" strokeWidth="2.4" clipPath={`url(#${id})`} />
            {Math.abs(best - p) > 0.02 && <line x1={x(best)} x2={x(best)} y1={y(at(best)[by]) - 5} y2={y(at(best)[by]) - 17} stroke="var(--ty-light)" strokeWidth="2" strokeLinecap="round" />}
            {moved && <><circle cx={x(0)} cy={y(c.now[by])} r="3.5" fill="var(--ty-paper)" stroke="var(--ty-ink)" strokeWidth="1.5" /><line x1={x(p)} x2={x(p)} y1={y(here[by])} y2={base} stroke="var(--ty-light)" strokeDasharray="2 3" /></>}
            <NowOrb x={x(p)} y={y(here[by]) - 12} r={13} />
            {ends.map((q) => <text key={q} x={x(q)} y={HIGH - 6} textAnchor={q === LOW ? "start" : q === TOP ? "end" : "middle"}>{q === 0 ? "bugün" : money(c.price * (1 + q))}</text>)}
            {moved && <text x={clamp(x(p), 20, W - 20)} y={HIGH - 6} textAnchor="middle" className="on">{money(c.price * (1 + p))}</text>}
          </svg>)}
        {W > 0 && Math.abs(best - p) > 0.05 && <button type="button" tabIndex={-1} className="le-peak" style={{ left: clamp(x(best), 30, W - 30), top: y(at(best)[by]) - 36 }} onPointerDown={(e) => e.stopPropagation()} onClick={() => roll(best)}>Tepe</button>}
      </div>
      <div className="le-read">
        {[["Ciro", "lira"], ["Kâr", "kar"], ["Ton", "ton"]].map(([label, k]) => <span key={k} data-on={k === by || undefined}><small>{label}</small>{moved ? <Signed plus v={here[k] - c.now[k]} {...numOf(k)} still /> : <Num v={c.now[k]} {...numOf(k)} still />}{moved && <Delta v={here[k] / c.now[k] - 1} digits={1} />}</span>)}
      </div>
    </section>
  )
}
