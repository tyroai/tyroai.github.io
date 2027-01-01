// Paket merceği: fiyat eğrisi (küreyi tut, kaydır), abonelerin dönemi, paketi en çok satan ve satabilecek dükkânlar.
import { useMemo, useRef } from "react"
import { Button, curve, Delta, Lens, linear, money, NowOrb, num, Num, pct, signedPct, useSize, Why } from "@tyro/ui"
import { dealer, openDealer, priceImpact } from "@/state/index.js"
import { houseOf } from "./house.js"
import { Shop } from "./Shop.jsx"
import "@/lens/Dealer.css"

function Curve({ p, now, best, onPrice, onCommit }) {
  const [ref, { w }] = useSize(), last = useRef(now.to), H = 190, lo = Math.round(p.list * 0.7 / 10) * 10, hi = Math.round(p.list * 1.4 / 10) * 10
  const pts = useMemo(() => Array.from({ length: 46 }, (_, i) => { const v = lo + ((hi - lo) * i) / 45; return [v, priceImpact(p.id, v).next] }), [p, lo, hi])
  const a = Math.min(...pts.map((q) => q[1])), b = Math.max(...pts.map((q) => q[1])), x = linear([lo, hi], [10, w - 10]), y = linear([a, b], [H - 44, 34]), line = pts.map(([v, r]) => [x(v), y(r)])
  const set = (e) => { const r = ref.current.getBoundingClientRect(), v = Math.max(lo, Math.min(hi, Math.round(x.invert(e.clientX - r.left) / 10) * 10)), hit = [p.list, best.to].find((q) => Math.abs(q - v) <= (hi - lo) * 0.012); last.current = hit ?? v; onPrice(p.id, last.current) }
  const keys = (e) => { const d = { ArrowRight: 10, ArrowUp: 10, ArrowLeft: -10, ArrowDown: -10 }[e.key]; if (d) { e.preventDefault(); onCommit(p.id, Math.max(lo, Math.min(hi, now.to + d))) } }
  return (
    <div ref={ref} className="by-curve" role="slider" tabIndex={0} aria-label="Aylık fiyat" aria-valuemin={lo} aria-valuemax={hi} aria-valuenow={now.to} onKeyDown={keys} onPointerDown={(e) => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); set(e) }} onPointerMove={(e) => e.buttons && set(e)} onPointerUp={() => onCommit(p.id, last.current)}>
      {w > 0 && <svg width={w} height={H} aria-hidden="true">
        <defs><linearGradient id="by-hill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style={{ stopColor: "var(--by-warm)" }} stopOpacity=".7" /><stop offset="1" style={{ stopColor: "var(--by-warm)" }} stopOpacity="0" /></linearGradient><clipPath id="by-hill-c"><rect x={Math.min(x(p.list), x(now.to))} width={Math.abs(x(now.to) - x(p.list))} height={H} /></clipPath></defs>
        <path d={`${curve(line)}L${w - 10} ${H - 26}L10 ${H - 26}Z`} className="by-hill" />
        <path d={`${curve(line)}L${w - 10} ${H - 26}L10 ${H - 26}Z`} fill="url(#by-hill)" clipPath="url(#by-hill-c)" />
        <path d={curve(line)} className="by-beat" />
        {best.delta > 0 && best.to !== now.to && <g data-tip={`En iyisi ₺${num(best.to)}`}><circle cx={x(best.to)} cy={y(best.next)} r="5" className="by-peak" /><circle cx={x(best.to)} cy={y(best.next)} r="14" fill="transparent" /></g>}
        <path d={`M${x(p.list)} ${y(p.arr) + 8}V${H - 26}`} className="by-list-line" /><text x={x(p.list)} y={H - 10} className="by-when">liste ₺{num(p.list)}</text>
        <NowOrb x={x(now.to)} y={y(now.next)} r={11} />
      </svg>}
    </div>
  )
}
const Row = ({ items, unit }) => <div className="by-minis">{items.map((d) => { const h = houseOf(d), i = d.n; return <button key={d.id} type="button" data-tip={`${d.name}, ${d.city}`} onClick={() => openDealer(d.id)}><span><Shop house={h} sign={false} /></span><b>{i}</b><small>{d.name}</small></button> })}</div>

export function PackageLens({ p, fixed, now, best, rows, onPrice, onCommit, onClose }) {
  const pick = (list) => list.slice(0, 4).map((r) => ({ ...dealer(r.dealer), n: r.cells[p.i] })).filter((d) => d.id), sells = pick([...rows].sort((a, b) => b.cells[p.i] - a.cells[p.i])), miss = pick(rows.filter((r) => r.gap === p.i)), trial = now.to !== p.list
  const why = [{ label: "Bugün", v: p.arr, text: money(p.arr) }, { label: `Fiyat ${signedPct(now.change, 0)}`, v: p.arr * now.change, text: money(Math.abs(p.arr * now.change)), op: now.change < 0 ? "−" : "+", tone: "var(--ty-light)" }, { label: `${num(Math.abs(now.lost))} abone ${now.lost < 0 ? "gelir" : "gider"}`, v: now.next - p.arr * (1 + now.change), text: money(Math.abs(now.next - p.arr * (1 + now.change))), op: now.lost < 0 ? "+" : "−", tone: "var(--ty-ink-4)" }, { label: "Yıllık ciro", text: money(now.next), total: true }]
  return (
    <Lens open id={p.id} title={p.name} sub={p.note} onClose={onClose} foot={fixed ? null : trial ? <Button kind="soft" onClick={() => onCommit(p.id, null)}>Listeye dön</Button> : best.delta > 0 ? <Button kind="light" onClick={() => onCommit(p.id, best.to)}>₺{num(best.to)} dene</Button> : null}>
      <div className="by-lens-top"><Why rows={why} source="Abone tepkisi paketin fiyat esnekliğinden"><Num v={now.next} kind="money" className="ty-big" /></Why><span><span className="ty-3">yıllık ciro</span>{trial ? <Delta v={now.next / now.arr - 1} /> : null}<i className="ty-gap" /><b>₺{num(now.to)}</b><span className="ty-3">aylık</span></span></div>
      {!fixed && <Curve p={p} now={now} best={best} onPrice={onPrice} onCommit={onCommit} />}
      <div className="by-facts">
        <div data-tip={`Son 90 günde ${num(p.fresh90)} yeni`}><Num v={now.live} className="ty-mid" /><span className="ty-3 ty-s">abonelik</span></div>
        <div data-tip="Son bir yılın yenileme oranı"><Num v={p.breath} kind="pct" className="ty-mid" /><span className="ty-3 ty-s">yenileme</span></div>
        <div data-tip={`${num(p.yearlyN)} yıllık, ${num(p.monthlyN)} aylık`}><Num v={p.yearlyN / Math.max(1, p.live)} kind="pct" className="ty-mid" /><span className="ty-3 ty-s">yıllık öder</span></div>
      </div>
      {!fixed && <section className="by-sec"><header><b>En çok satan</b><i className="ty-gap" /><span className="ty-3">{p.dealers} bayide</span></header><Row items={sells} /></section>}
      {!fixed && miss.length > 0 && <section className="by-sec"><header><b>Satabilecek</b><i className="ty-gap" /><span className="ty-3" data-tip="Benzerlerine göre payı düşük">{rows.filter((r) => r.gap === p.i).length} bayi</span></header><Row items={miss} /></section>}
    </Lens>
  )
}
