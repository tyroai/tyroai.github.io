// Paket vitrininin elle tutulan yerleri: kapak (fiyatı çeker), gövde (teller hangi bayinin), fiyat etiketi ve ad. Camı ve telleri Vitrine çizer.
import { memo, useRef } from "react"
import AiChat02Icon from "@hugeicons/core-free-icons/AiChat02Icon"
import Calendar03Icon from "@hugeicons/core-free-icons/Calendar03Icon"
import ChartLineData01Icon from "@hugeicons/core-free-icons/ChartLineData01Icon"
import CreditCardPosIcon from "@hugeicons/core-free-icons/CreditCardPosIcon"
import GiftCardIcon from "@hugeicons/core-free-icons/GiftCardIcon"
import PackageIcon from "@hugeicons/core-free-icons/PackageIcon"
import { Icon, money, num, signedPct } from "@tyro/ui"

/** Paketin işareti: yazısız da tanınır */
export const SIGNS = { asistan: AiChat02Icon, kasa: CreditCardPosIcon, stok: PackageIcon, randevu: Calendar03Icon, sadakat: GiftCardIcon, rapor: ChartLineData01Icon }
/** p: paket · x, y: ön sol alt köşe · kx: px/abone, ky: px/₺ · deep: [dx, dy] · sign: adın ortası, count: abone sayısı adın yanında, altında ya da yok · now: priceImpact · best: bestPrice */
export const Crystal = memo(function Crystal({ p, x, y, kx, ky, deep: [dx, dy], sign, count, now, best, on, fixed, onPrice, onCommit, onOpen, onPoint }) {
  const grab = useRef(null), w = Math.max(6, Math.max(now.live, p.live) * kx), h = now.to * ky, trial = now.to !== p.list, mid = x + w / 2
  const snap = (v) => { const r = Math.round(v / 10) * 10, hit = [p.list, best.to].find((q) => Math.abs(q - v) < 12); return Math.max(Math.round(p.list * 0.7 / 10) * 10, Math.min(Math.round(p.list * 1.4 / 10) * 10, hit ?? r)) }
  const down = (e) => { if (e.button) return; e.preventDefault(); e.currentTarget.focus({ preventScroll: true, focusVisible: false }); e.currentTarget.setPointerCapture(e.pointerId); grab.current = { y: e.clientY, from: now.to, last: now.to } }
  const move = (e) => { const q = grab.current; if (!q) return; const v = snap(q.from + (q.y - e.clientY) / ky); if (v !== q.last) { q.last = v; onPrice(p.id, v) } }
  const up = () => { const q = grab.current; grab.current = null; if (q && q.last !== q.from) onCommit(p.id, q.last) }
  const keys = (e) => {
    if (e.key === "Enter") { e.preventDefault(); onOpen(p.id); return }
    if (e.key === "Escape" && grab.current) { e.stopPropagation(); e.preventDefault(); onPrice(p.id, null); grab.current = null; return }
    const d = { ArrowUp: 10, ArrowRight: 10, ArrowDown: -10, ArrowLeft: -10, PageUp: 50, PageDown: -50 }[e.key], v = e.key === "Home" ? p.list : d ? snap(now.to + d) === now.to ? now.to + d : snap(now.to + d) : null
    if (v != null) { e.preventDefault(); onCommit(p.id, v) }
  }
  const point = (e) => { const r = e.currentTarget.getBoundingClientRect(), a = e.clientX - r.left; onPoint(p.id, a / (p.live * kx), x + a, y - h + 8 + e.clientY - r.top, e.pointerType) }
  return (
    <>
      <button type="button" tabIndex={fixed ? 0 : -1} className="by-body" style={{ left: x, top: y - h + 8, width: w, height: h - 8 }} aria-label={p.name} onPointerMove={point} onPointerLeave={() => onPoint(null)} onClick={() => onOpen(p.id)} />
      {!fixed && <button type="button" role="slider" className="by-lid" style={{ left: x - 4, top: y - h - dy - 18, width: w + dx + 8, height: dy + 32 }} aria-label={`${p.name} aylık fiyatı`} aria-valuenow={now.to} aria-valuemin={Math.round(p.list * 0.7)} aria-valuemax={Math.round(p.list * 1.4)} aria-valuetext={`${now.to} lira`}
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onKeyDown={keys} onDoubleClick={() => onCommit(p.id, null)}><i style={{ bottom: 15, left: 4, width: w }} /></button>}
      <div className="by-price" data-lit={trial || undefined} style={{ left: Math.max(dx < 20 ? 30 : 0, w < 56 ? mid : x + Math.min(44, w * 0.3)), top: y - h + 4 }}><b>₺{num(now.to)}</b>{trial && <small>{signedPct(now.change, 0)}</small>}</div>
      {trial && <div className="by-effect" data-good={now.delta >= 0 || undefined} style={{ left: Math.max(44, x + (w + dx) / 2), top: y - h - dy - 42 }}>{now.delta >= 0 ? "+" : "−"}{money(Math.abs(now.delta))}</div>}
      <div className="by-name" data-on={on || undefined} data-count={count || undefined} style={{ left: sign, top: y + (count === "alt" ? 11 : 15) }}><Icon of={SIGNS[p.id]} size={17} weight={1.5} /><b>{p.name}</b>{count && <span>{num(now.live)}</span>}</div>
    </>
  )
})
