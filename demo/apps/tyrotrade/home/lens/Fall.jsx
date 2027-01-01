// Kâr-zarar şelalesi: marj bir su; her gider onu bir basamak aşağı düşürür, demuraj sıcak akar. Deniz çizgisinin altı zarar.
import { useId } from "react"
import { hideTip, money, showTip, useReveal, useSize, useSpring } from "@tyro/ui"

import { modeOf } from "../state/modes.js"
import { tx, word } from "../state/words.js"

const usd = (v) => money(v, "USD")
const H = 188, TOP = 24, BOTTOM = H - 46
const Box = ({ title, rows }) => <div><b>{title}</b><dl>{rows.map(([k, v]) => <div key={k} style={{ display: "contents" }}><dt>{k}</dt><dd>{v}</dd></div>)}</dl></div>

/** Basamaklar: { label, v (düşüş ya da düzey), to: sonraki düzey, hot, rows } */
function steps(s) {
  const p = s.pl, margin = p.sales - p.purchase, freight = p.costs.find((c) => c.name === "Freight")?.usd ?? 0
  const rest = p.costs.filter((c) => c.name !== "Freight"), other = margin - freight - p.est
  const soFar = s.risk.soFar + s.risk.settled, burn = soFar + s.risk.toCome, left = p.est - burn
  return [
    { label: tx("Marj", "Margin"), v: margin, to: margin, rows: [[tx("Satış", "Sales"), usd(p.sales)], [tx("Alış", "Purchase"), usd(-p.purchase)]] },
    ...(freight > 0 ? [{ label: word("Freight"), v: -freight, to: margin - freight, rows: [[tx("Ton başına", "Per tonne"), money(freight / s.tons, "USD", 2)]] }] : []), // navlun satıcıdaysa basamak yok
    { label: tx("Diğer", "Other"), v: -other, to: p.est, rows: rest.map((c) => [word(c.name), usd(c.usd)]) },
    ...(burn > 0 ? [{ label: modeOf(s).burn, v: -burn, to: left, mid: p.est - soFar, hot: true, rows: [[tx("Bugüne dek", "So far"), usd(soFar)], [tx("Gelecek", "Still to come"), usd(s.risk.toCome)]] }] : []),
    { label: left < 0 ? tx("Zarar", "Loss") : tx("Kâr", "Profit"), v: left, to: left, end: true, rows: [[tx("Ton başına", "Per tonne"), money(left / s.tons, "USD", 2)], [tx("Bekleme öncesi", "Before waiting"), usd(p.est)]] },
  ]
}

export function Fall({ ship }) {
  const [box, { w }] = useSize()
  const id = `f${useId().replace(/[^a-z0-9]/gi, "")}`
  const list = steps(ship), n = list.length, p = useReveal(900, ship.id)
  const levels = useSpring(list.map((s) => s.to), { stiffness: 140, damping: 22 })
  const safe = levels.length === n ? levels : list.map((s) => s.to)
  const lo = Math.min(0, ...safe), hi = Math.max(...safe), y = (v) => BOTTOM - ((v - lo) / (hi - lo || 1)) * (BOTTOM - TOP), sea = y(0)
  const col = w / n, lip = 15
  // Yüzey: düz havuz, sonra dudaktan aşağı
  const drop = (i) => { const a = y(safe[i - 1]), b = y(safe[i]); if (Math.abs(a - b) < 1) return ""; const x = col * i, k = Math.min(lip, Math.abs(b - a) * 0.5 + 2); return `H${x - 5}C${x + 2} ${a} ${x + 4} ${a + k * 0.5} ${x + 5} ${a + k}V${Math.max(a + k, b - 5)}Q${x + 6} ${b} ${x + 12} ${b}` }
  const top = w > 0 ? `M0 ${y(safe[0])}${safe.slice(1).map((_, i) => drop(i + 1)).join("")}H${w}` : ""
  return (
    <div ref={box} className="th-fall" role="img" aria-label={list.map((s) => `${s.label} ${usd(s.v)}`).join(", ")}>
      {w > 0 && (
        <svg width={w} height={H} onPointerLeave={hideTip}>
          <defs>
            <linearGradient id={`${id}w`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--ty-ink)" stopOpacity=".24" /><stop offset="1" stopColor="var(--ty-ink)" stopOpacity=".035" /></linearGradient>
            <linearGradient id={`${id}r`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--ty-bad)" stopOpacity=".1" /><stop offset="1" stopColor="var(--ty-bad)" stopOpacity=".34" /></linearGradient>
            <clipPath id={`${id}a`}><rect x="0" y="0" width={w} height={sea} /></clipPath><clipPath id={`${id}u`}><rect x="0" y={sea} width={w} height={H} /></clipPath>
            <clipPath id={`${id}v`}><rect x="0" y="-10" width={w * p} height={H + 20} /></clipPath>
          </defs>
          <g clipPath={`url(#${id}v)`}>
            <path d={`${top}V${sea}H0Z`} fill={`url(#${id}w)`} clipPath={`url(#${id}a)`} />
            <path d={`${top}V${sea}H0Z`} fill={`url(#${id}r)`} clipPath={`url(#${id}u)`} />
            <path d={top} fill="none" stroke="var(--ty-ink)" strokeWidth="1.700" strokeLinejoin="round" />
            {/* düşen su */}
            {list.map((s, i) => {
              if (!i || s.end) return null
              const a = y(safe[i - 1]) + 5, b = y(safe[i]), x = col * i
              if (b - a < 5) return null
              const mid = s.hot && ship.risk.toCome > 0 ? a + (b - a) * ((ship.risk.soFar + ship.risk.settled) / -s.v) : b
              return (
                <g key={s.label} strokeLinecap="round">
                  {[0, 1, 2, 3, 4].map((k) => { const px = x + 7.500 + k * 2.700, pa = a + 3 + k * k * 1.300, pb = b - 1 - (k % 2) * 3; return pb > pa && (s.hot
                    ? <g key={k} stroke={heatOf(k)}><path d={`M${px} ${Math.min(pa, mid)}V${Math.min(pb, mid)}`} strokeWidth="1.900" opacity={1 - k * 0.14} />{pb > mid && <path d={`M${px} ${mid + 3}V${pb}`} strokeWidth="1.400" strokeDasharray="1.500 3.500" opacity={0.9 - k * 0.12} />}</g>
                    : <path key={k} d={`M${px} ${pa}V${pb}`} stroke="var(--ty-ink)" strokeWidth="1.100" opacity={0.42 - k * 0.075} />) })}
                </g>
              )
            })}
          </g>
          <path d={`M0 ${sea}H${w}`} stroke={lo < 0 ? "var(--ty-ink-3)" : "var(--ty-line-2)"} strokeDasharray={lo < 0 ? "2 3" : undefined} />
          {list.map((s, i) => {
            const end = s.end && i === n - 1, x = end ? w - 2 : i ? col * i + 24 : 2, low = y(safe[i]), ty = s.to < 0 ? low + (end ? 19 : 16) : Math.max(12, low - 9)
            return (
              <g key={s.label} onPointerMove={(e) => showTip(e.clientX, e.clientY, <Box title={s.label} rows={s.rows} />)}>
                <rect x={col * i} width={col} height={H} fill="transparent" />
                <text x={x} y={ty} textAnchor={end ? "end" : "start"} className="th-fall-v" data-end={end || undefined} data-tone={s.hot || (end && s.to < 0) ? "bad" : undefined}>{usd(s.v)}</text>
                <text x={x} y={H - 6} textAnchor={end ? "end" : "start"} className="th-stop" data-on={end || undefined}>{s.label}</text>
              </g>
            )
          })}
        </svg>
      )}
    </div>
  )
}
const heatOf = (k) => ["#f2a02a", "#ee7a24", "#e5562a", "#d63d2c", "#c02b2b"][k]
