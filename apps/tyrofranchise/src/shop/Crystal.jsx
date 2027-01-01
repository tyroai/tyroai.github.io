// Paket kristali: eni canlı abonelik, boyu aylık fiyat; ön yüzünün alanı yıllık cirodur. Üstünden tut, çek:
// fiyat uzar, abone gider, kristal incelir. Işık yalnız denenen fiyatta ve TYRO'nun gördüğü payda yanar.
import { memo, useRef } from "react"
import AiChat02Icon from "@hugeicons/core-free-icons/AiChat02Icon"
import Calendar03Icon from "@hugeicons/core-free-icons/Calendar03Icon"
import ChartLineData01Icon from "@hugeicons/core-free-icons/ChartLineData01Icon"
import CreditCardPosIcon from "@hugeicons/core-free-icons/CreditCardPosIcon"
import GiftCardIcon from "@hugeicons/core-free-icons/GiftCardIcon"
import PackageIcon from "@hugeicons/core-free-icons/PackageIcon"
import { Icon, money, num, signedPct } from "@tyro/ui"

/** Camın içine oyulan işaret: paket yazısız da tanınır */
export const SIGNS = { asistan: AiChat02Icon, kasa: CreditCardPosIcon, stok: PackageIcon, randevu: Calendar03Icon, sadakat: GiftCardIcon, rapor: ChartLineData01Icon }
export const DX = 20, DY = 13
export const CrystalDefs = () => (
  <svg className="by-defs" width="0" height="0" aria-hidden="true"><defs>
    <linearGradient id="by-q-front" x1="0" y1="0" x2=".35" y2="1"><stop offset="0" style={{ stopColor: "var(--by-q0)" }} /><stop offset=".5" style={{ stopColor: "var(--by-q1)" }} /><stop offset="1" style={{ stopColor: "var(--by-q2)" }} /></linearGradient>
    <linearGradient id="by-q-side" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style={{ stopColor: "var(--by-q3)" }} /><stop offset="1" style={{ stopColor: "var(--by-q4)" }} /></linearGradient>
    <linearGradient id="by-q-top" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style={{ stopColor: "var(--by-q5)" }} /><stop offset="1" style={{ stopColor: "var(--by-q6)" }} /></linearGradient>
    <linearGradient id="by-l-front" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style={{ stopColor: "var(--by-hot)" }} stopOpacity=".96" /><stop offset=".3" style={{ stopColor: "var(--by-warm)" }} stopOpacity=".95" /><stop offset="1" style={{ stopColor: "var(--by-deep)" }} stopOpacity=".94" /></linearGradient>
    <linearGradient id="by-l-side" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style={{ stopColor: "var(--by-warm)" }} /><stop offset="1" style={{ stopColor: "var(--ty-light)" }} /></linearGradient>
    <linearGradient id="by-room" x1="0" y1="1" x2="0" y2="0"><stop offset="0" style={{ stopColor: "var(--by-warm)" }} stopOpacity=".62" /><stop offset="1" style={{ stopColor: "var(--by-warm)" }} stopOpacity=".12" /></linearGradient>
    <linearGradient id="by-glare" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#fff" stopOpacity=".7" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
    <linearGradient id="by-foot" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style={{ stopColor: "var(--by-q2)" }} stopOpacity=".55" /><stop offset="1" style={{ stopColor: "var(--by-q2)" }} stopOpacity="0" /></linearGradient>
    <linearGradient id="by-foot-l" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style={{ stopColor: "var(--by-warm)" }} stopOpacity=".75" /><stop offset="1" style={{ stopColor: "var(--by-warm)" }} stopOpacity="0" /></linearGradient>
    <radialGradient id="by-caus" cx=".3" cy=".5" r=".7"><stop offset="0" style={{ stopColor: "var(--by-warm)" }} stopOpacity=".75" /><stop offset="1" style={{ stopColor: "var(--by-warm)" }} stopOpacity="0" /></radialGradient>
    <filter id="by-blur" x="-40%" y="-80%" width="180%" height="260%"><feGaussianBlur stdDeviation="9" /></filter>
    <pattern id="by-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V6" style={{ stroke: "var(--ty-ink-4)" }} strokeWidth="1" opacity=".7" /></pattern>
  </defs></svg>
)
const face = (x, y, w, h) => ({ front: `M${x} ${y}h${w}v${-h}h${-w}z`, top: `M${x} ${y - h}l${DX} ${-DY}h${w}l${-DX} ${DY}z`, side: `M${x + w} ${y}l${DX} ${-DY}v${-h}l${-DX} ${DY}z` })

/** p: paket · at: { x, y } sol alt köşe · k: { x: px/abone, y: px/₺ } · now: priceImpact · best: bestPrice · cuts: bayi dilimleri (abone) · mark: [başlangıç, adet] aydınlanan dilim */
export const Crystal = memo(function Crystal({ p, x, y, kx, ky, now, best, cuts, mark, on, dim, fixed, onPrice, onCommit, onOpen }) {
  const grab = useRef(null), w0 = p.live * kx, h0 = p.list * ky, w = Math.max(6, now.live * kx), h = now.to * ky, trial = now.to !== p.list, f = face(x, y, w, h), g = face(x, y, w0, h0), room = !trial && !fixed && best.delta > 20000 ? (best.to - p.list) * ky : 0
  const snap = (v) => { const r = Math.round(v / 10) * 10, hit = [p.list, best.to].find((q) => Math.abs(q - v) < 12); return Math.max(Math.round(p.list * 0.7 / 10) * 10, Math.min(Math.round(p.list * 1.4 / 10) * 10, hit ?? r)) }
  const down = (e) => { if (e.button) return; e.preventDefault(); e.currentTarget.focus({ preventScroll: true }); e.currentTarget.setPointerCapture(e.pointerId); grab.current = { y: e.clientY, from: now.to, last: now.to } }
  const move = (e) => { const q = grab.current; if (!q) return; const v = snap(q.from + (q.y - e.clientY) / ky); if (v !== q.last) { q.last = v; onPrice(p.id, v) } }
  const up = () => { const q = grab.current; grab.current = null; if (q && q.last !== q.from) onCommit(p.id, q.last) }
  const keys = (e) => {
    if (e.key === "Enter") { e.preventDefault(); onOpen(p.id); return }
    if (e.key === "Escape" && grab.current) { e.stopPropagation(); e.preventDefault(); onPrice(p.id, null); grab.current = null; return }
    const d = { ArrowUp: 10, ArrowRight: 10, ArrowDown: -10, ArrowLeft: -10, PageUp: 50, PageDown: -50 }[e.key], v = e.key === "Home" ? p.list : d ? snap(now.to + d) === now.to ? now.to + d : snap(now.to + d) : null
    if (v != null) { e.preventDefault(); onCommit(p.id, v) }
  }
  let sum = 0
  const lines = cuts.map((n) => (sum += n)).filter((s, i) => s < now.live && cuts[i] * kx > 4.5).map((s) => `M${x + s * kx} ${y}v${-h}l${DX} ${-DY}`).join("")
  return (
    <>
      <svg className="by-crystal" data-lit={trial || undefined} data-on={on || undefined} data-dim={dim || undefined} aria-hidden="true">
        <ellipse cx={x + w * 0.62 + 24} cy={y + 9} rx={w * 0.62 + 26} ry="11" className="by-q-cast" filter="url(#by-blur)" />
        {(trial || on) && <ellipse cx={x + w * 0.7 + 40} cy={y + 10} rx={w * 0.5 + 40} ry="13" fill="url(#by-caus)" filter="url(#by-blur)" />}
        {trial && <><path d={g.front} className="by-was" />{w < w0 && <path d={`M${x + w} ${y}h${w0 - w}v${-Math.min(h0, h)}h${w - w0}z`} fill="url(#by-hatch)" />}</>}
        {room > 3 && <g className="by-room"><path d={`M${x} ${y - h}v${-room}h${w}v${room}z`} fill="url(#by-room)" /><path d={`M${x + w} ${y - h}l${DX} ${-DY}v${-room}l${-DX} ${DY}z`} fill="url(#by-room)" opacity=".7" /><path d={`M${x} ${y - h - room}l${DX} ${-DY}h${w}l${-DX} ${DY}z`} className="by-room-top" /></g>}
        {/* arka kenarlar camın içinden görünür */}
        <path d={`M${x} ${y}l${DX} ${-DY}h${w}M${x + DX} ${y - DY}v${-h}`} className="by-q-back" />
        <path d={f.side} fill={trial ? "url(#by-l-side)" : "url(#by-q-side)"} /><path d={f.top} fill={trial ? "url(#by-l-side)" : "url(#by-q-top)"} className="by-q-lid" /><path d={f.front} fill={trial ? "url(#by-l-front)" : "url(#by-q-front)"} />
        {mark && mark[1] > 0 && <><path d={`M${x + mark[0] * kx} ${y}h${Math.max(2, mark[1] * kx)}v${-h}h${-Math.max(2, mark[1] * kx)}z`} className="by-slab" /><path d={`M${x + mark[0] * kx} ${y - h}l${DX} ${-DY}h${Math.max(2, mark[1] * kx)}l${-DX} ${DY}z`} className="by-slab" /></>}
        <path d={lines} className="by-cut" />
        <path d={`M${x} ${y}v${-h}h${Math.min(w * 0.42, 70)}L${x + Math.min(w * 0.1, 18)} ${y}z`} fill="url(#by-glare)" className="by-q-glare" />
        <path d={`M${x} ${y}v${-h}h${w}v${h}M${x} ${y - h}l${DX} ${-DY}h${w}M${x + w} ${y - h}l${DX} ${-DY}v${h}`} className="by-q-edge" />
        <path d={`M${x} ${y + 1}h${w}v${Math.min(46, h * 0.2)}h${-w}z`} fill={trial ? "url(#by-foot-l)" : "url(#by-foot)"} opacity=".55" />
      </svg>
      {h > 90 && <span className="by-etch" data-lit={trial || undefined} style={{ left: x, width: w, top: y - Math.min(h - 46, Math.max(64, h * 0.46)) }}><Icon of={SIGNS[p.id]} size={Math.round(Math.min(84, w * 0.56, h * 0.42))} weight={1.1} /></span>}
      <button type="button" tabIndex={fixed ? 0 : -1} className="by-body" style={{ left: x, top: y - h + 8, width: w, height: h - 8 }} aria-label={p.name} onClick={() => onOpen(p.id)} />
      {!fixed && <button type="button" role="slider" className="by-lid" style={{ left: x - 2, top: y - h - DY - 12, width: w + DX + 4, height: DY + 28 }} aria-label={`${p.name} aylık fiyatı`} aria-valuenow={now.to} aria-valuemin={Math.round(p.list * 0.7)} aria-valuemax={Math.round(p.list * 1.4)} aria-valuetext={`${now.to} lira`}
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onKeyDown={keys} onDoubleClick={() => onCommit(p.id, null)}><i /></button>}
      <div className="by-price" data-lit={trial || undefined} data-slim={w < 62 || undefined} style={{ left: x, top: y - h + 10, width: w }}><b>₺{num(now.to)}</b>{trial && <small>{signedPct(now.change, 0)}</small>}</div>
      {trial && <div className="by-effect" data-good={now.delta >= 0 || undefined} style={{ left: x + (w + DX) / 2, top: y - h - DY - 34 }}>{now.delta >= 0 ? "+" : "−"}{money(Math.abs(now.delta))}</div>}
      <div className="by-name" style={{ left: x + Math.max(w, w0) / 2, top: y + 12 }}><b>{p.name}</b>{w > 38 && <span>{num(now.live)}</span>}</div>
    </>
  )
})
