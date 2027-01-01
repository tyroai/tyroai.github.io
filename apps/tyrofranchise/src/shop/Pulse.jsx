// Bayinin nabzı: üstte canlı abonelik, altta her ay gelen (yukarı) ve kaçan (aşağı). Ucundaki küre bugündür.
import { useEffect } from "react"
import { curve, hideTip, linear, money, monthYear, month, NowOrb, num, showTip, tipBox, useReveal, useSize } from "@tyro/ui"
import { monthDate, pulse, useSel } from "@/state/index.js"

export function Pulse({ id, height = 132 }) {
  useEffect(() => hideTip, []) // sayfa değişirse ipucu ortada kalmasın
  const all = useSel(pulse, id), [ref, { w }] = useSize(), p = useReveal(800, w > 0 ? id : 0)
  const at = Math.max(0, all.findIndex((x) => x.live > 0) - 1), data = all.slice(at), n = data.length
  const x = linear([0, Math.max(1, n - 1)], [6, w - 8]), lo = Math.min(...data.map((d) => d.live)), hi = Math.max(...data.map((d) => d.live), lo + 1), y = linear([Math.max(0, lo - (hi - lo) * 0.3), hi], [66, 10])
  const most = Math.max(...data.map((d) => Math.max(d.fresh, d.lost)), 1), base = 104, k = 26 / most, bw = Math.min(9, Math.max(3, (w / n) * 0.5)), pts = data.map((d, i) => [x(i), y(d.live)])
  const tip = (e) => { const r = e.currentTarget.getBoundingClientRect(), i = Math.max(0, Math.min(n - 1, Math.round(x.invert(e.clientX - r.left)))), d = data[i]; showTip(r.left + x(i), r.top + y(d.live) - 4, tipBox(monthYear(monthDate(d.m)), [["Abonelik", num(d.live)], ["Yeni", num(d.fresh)], ["Kaçan", num(d.lost)], ["Ciro", money(d.ciro)]])) }
  return (
    <div ref={ref} className="by-pulse" style={{ height }}>
      {w > 0 && (
        <svg width={w} height={height} role="img" aria-label="Aylık nabız" onPointerMove={tip} onPointerLeave={hideTip}>
          <defs><linearGradient id="by-ink-fade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style={{ stopColor: "var(--ty-ink)" }} stopOpacity=".15" /><stop offset="1" style={{ stopColor: "var(--ty-ink)" }} stopOpacity="0" /></linearGradient><clipPath id={`by-clip-${id}`}><rect width={w * p} height={height} /></clipPath></defs>
          <line x1="2" x2={w - 2} y1={base + 0.5} y2={base + 0.5} className="by-zero" />
          <g clipPath={`url(#by-clip-${id})`}>
            <path d={`${curve(pts)}L${x(n - 1)} 76L${x(0)} 76Z`} fill="url(#by-ink-fade)" /><path d={curve(pts)} className="by-beat" />
            {data.map((d, i) => <g key={d.m}>{d.fresh > 0 && <rect x={x(i) - bw / 2} y={base - d.fresh * k} width={bw} height={d.fresh * k} rx={Math.min(2, bw / 3)} className="by-in" />}{d.lost > 0 && <rect x={x(i) - bw / 2} y={base + 1.5} width={bw} height={d.lost * k * 0.8} rx={Math.min(2, bw / 3)} className="by-out" />}</g>)}
          </g>
          {p > 0.98 && <NowOrb x={x(n - 1)} y={y(data[n - 1].live)} r={5.5} />}
          {data.map((d, i) => monthDate(d.m).getMonth() === 0 && i > 0 && i < n - 1 ? <text key={d.m} x={x(i)} y={height - 1} className="by-when">{monthDate(d.m).getFullYear()}</text> : i === 0 && n > 6 ? <text key={d.m} x="2" y={height - 1} className="by-when" style={{ textAnchor: "start" }}>{month(monthDate(d.m))}</text> : null)}
          <rect width={w} height={height} fill="transparent" />
        </svg>
      )}
    </div>
  )
}
/** Ziyaret çizgisi: geçmiş altı ay, küre bugün, sağda planlananlar */
export function Visits({ d, onCancel, person }) {
  const [ref, { w }] = useSize(), back = 200, x = linear([-back, 40], [8, w - 10]), past = d.visits.filter((v) => v.day >= -back), next = d.plans.filter((v) => v.day >= 0)
  return (
    <div ref={ref} className="by-visits">
      {w > 0 && <>
        <i className="by-road" style={{ width: x(0) }} /><i className="by-road" data-ahead="" style={{ left: x(0) }} />
        {past.map((v) => <span key={v.id} className="by-stop" style={{ left: Math.min(x(v.day), x(0) - 22), "--k": v.score / 100 }} data-tip={`${v.kind}, ${v.score} puan: ${v.note}`} tabIndex={0} aria-label={`${v.kind} ${-v.day} gün önce, ${v.score} puan`}>{v.score}</span>)}
        <span className="by-now" style={{ left: x(0) }} data-tip="Bugün" />
        {next.map((v) => <button key={v.id} type="button" className="by-stop" data-plan="" style={{ left: Math.min(w - 12, x(v.day)) }} data-tip={`${person(v.who)?.name}, ${v.kind.toLocaleLowerCase("tr")}: vazgeçmek için dokun`} aria-label="Ziyareti iptal et" onClick={() => onCancel(v)}>{v.day || "•"}</button>)}
      </>}
    </div>
  )
}
