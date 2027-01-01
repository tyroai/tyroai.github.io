// Yükleme penceresi (gemide laycan): ışıklı bant kabul edilen günler, her taşıt varacağı günde. Bandın içindeyse olur, dışındaysa kaçar.
import { useRef } from "react"
import { Icon, money, useSize } from "@tyro/ui"
import Tick02Icon from "@hugeicons/core-free-icons/Tick02Icon"
import { DAY, dayStart, fmtDay, fmtTime } from "../state/time.js"
import { days as span, tx } from "../state/words.js"
import { modeOf } from "../state/modes.js"
import { Hull } from "./Hull.jsx"
import { Vehicle } from "./Vehicle.jsx"

const usd = (v) => money(v, "USD"), SHIP = 62
const late = (at, to) => { const d = Math.ceil((at - dayStart(to)) / DAY); return tx(`${d} gün geç`, `${span(d)} late`) }
const per = (v) => `${v < 0 ? "−" : "+"}$${tx(Math.abs(v).toFixed(2).replace(".", ","), Math.abs(v).toFixed(2))}`

/**
 * lanes: [{ id, label, at, delta, total, until, open }] · to: kayıtlı son gün (ms) · show: gösterilen son (deneme)
 * pick/onPick: teklif seçimi · onDrag(gün)/onDrop: bandın sağ ucunu uzatma
 */
export function Window({ mode = "ship", cargo, laycan, show, lanes, pick, onPick, onDrag, onDrop }) {
  const [box, { w }] = useSize()
  const grab = useRef(null)
  const ends = lanes.map((l) => l.at), pad = onPick ? 78 : 8, W = w - pad
  const t0 = dayStart(Math.min(laycan.from, ...ends)) - (onPick ? 5.4 : 4) * DAY, t1 = dayStart(Math.max(laycan.to, ...ends)) + (onDrag ? 4 : 2.2) * DAY
  const x = (t) => ((t - t0) / (t1 - t0)) * W, a = x(laycan.from), b = x(show)
  const base = laycan.to - laycan.extended * DAY
  const days = (e) => Math.max(0, Math.round(((e.clientX - box.current.getBoundingClientRect().left) / W * (t1 - t0) + t0 - base) / DAY))
  const key = (e) => { if (e.key === "Enter") { e.preventDefault(); onDrop(); return } const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); onDrag(Math.max(0, Math.round((show - base) / DAY) + d)) } }
  return (
    <div ref={box} className="th-window" role={onPick ? "radiogroup" : undefined} aria-label={modeOf(mode).Window}>
      {w > 0 && <>
        <div className="th-band" style={{ left: a, width: b - a }}><time>{fmtDay(laycan.from)}</time><time>{fmtDay(show)}</time></div>
        {onDrag && <span className="th-band-grip" role="slider" tabIndex={0} aria-label={tx(`${modeOf(mode).Window} kapanışı`, `${modeOf(mode).Window} closes`)} aria-valuemin={0} aria-valuemax={14} aria-valuenow={Math.round((show - base) / DAY)} aria-valuetext={fmtDay(show)} style={{ left: b }} data-tip={tx("Uzatmak için çek", "Drag to extend")}
          onPointerDown={(e) => { grab.current = true; e.currentTarget.setPointerCapture(e.pointerId) }} onPointerMove={(e) => grab.current && onDrag(days(e))} onPointerUp={() => { if (grab.current) { grab.current = null; onDrop() } }} onPointerCancel={() => { grab.current = null }} onKeyDown={key} />}
        {lanes.map((l) => {
          const fits = l.at <= show, px = Math.max(SHIP, x(l.at + DAY / 2) + SHIP / 2), on = pick === l.id, Tag = onPick ? "button" : "div"
          return (
            <Tag key={l.id} type={onPick && "button"} role={onPick && "radio"} aria-checked={onPick && on} disabled={onPick && !l.open} className="th-lane" data-fits={fits || undefined} data-on={on || undefined} onClick={onPick && (() => onPick(l.id))}
              data-tip={onPick ? tx(`${fits ? "Varış" : "Kaçırıyor, varış"} ${fmtDay(l.at)}. ${l.open ? `Teklif ${fmtTime(l.until)} biter` : "Teklif bitti"}`, `${fits ? "Arrives" : "Misses, arrives"} ${fmtDay(l.at)}. ${l.open ? `Offer ends ${fmtTime(l.until)}` : "Offer ended"}`) : undefined}>
              <svg width={W} height="58" aria-hidden="true">
                <path d={`M0 44.500H${px - SHIP + 4}`} stroke={fits ? "var(--ty-light)" : "var(--ty-bad)"} strokeWidth="1.400" strokeDasharray={fits ? undefined : "3 3"} />
                <path d={`M${px} 44.500H${W}`} stroke="var(--ty-line-2)" />
                <g transform={`translate(${px - SHIP} ${mode === "ship" || mode === "box" ? 27 : mode === "air" ? 29 : 25}) scale(${SHIP / 150})`} opacity={l.open === false ? 0.4 : 1}>{mode === "ship" ? <Hull fill={0} /> : <Vehicle mode={mode} cargo={cargo} fill={0} />}</g>
                {!fits && <path d={`M${b + 2} 51H${Math.max(b + 8, px - SHIP / 2)}m-3.500-2.500l3.500 2.500l-3.500 2.500`} stroke="var(--ty-bad)" strokeWidth="1.300" fill="none" strokeLinecap="round" />}
                {!fits && <text x={b + (onDrag ? 11 : 5)} y="17" className="th-stop" style={{ fill: "var(--ty-bad)" }}>{late(l.at, show)}</text>}
              </svg>
              {l.label && <span className="th-lane-name">{l.label}{on && <Icon of={Tick02Icon} size={13} />}</span>}
              {onPick && <span className="th-lane-price"><b>{per(l.delta)}</b><small>{usd(l.total)}</small></span>}
            </Tag>
          )
        })}
      </>}
    </div>
  )
}
/** Varış geçmişi: her bildirim bir satır aşağıda, tarih sağa kaydıkça çizgi de kayar. Işık huzmesi: olası varış. */
export function Slip({ ship, accepted }) {
  const [box, { w }] = useSize()
  const log = ship.etaLog, r = ship.range, all = [...log.map((l) => l.eta), r.early, r.late]
  const t0 = Math.min(...all) - 1.2 * DAY, t1 = Math.max(...all) + 1.6 * DAY, x = (t) => 4 + ((t - t0) / (t1 - t0)) * (w - 8), y = (i) => 17 + i * 30
  const h = y(log.length - 1) + 58, days = [], floor = h - 21.5, peak = x(log[log.length - 1].eta), lo = x(r.early), hi = x(r.late), k = (peak - lo) / 2, q = (hi - peak) / 2
  for (let t = dayStart(t0) + DAY; t < t1; t += DAY * Math.max(1, Math.ceil((t1 - t0) / DAY / 8))) days.push(t)
  return (
    <div ref={box} className="th-slip" role="img" aria-label={log.map((l) => `${fmtDay(l.eta)}, ${l.why}`).join("; ")}>
      {w > 0 && (
        <svg width={w} height={h}>
          <defs><linearGradient id={`slip-${ship.id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--ty-light-hi)" stopOpacity=".75" /><stop offset="1" stopColor="var(--ty-light-hi)" stopOpacity=".08" /></linearGradient></defs>
          {r.n > 0 && r.late > r.early && <path data-tip={tx(`Olası varış ${fmtDay(r.early)} → ${fmtDay(r.late)}, ${r.n} geçmiş seferden`, `Likely ${fmtDay(r.early)} to ${fmtDay(r.late)}, from ${r.n} past voyages`)} d={`M${lo - 8} ${floor}C${lo + k} ${floor} ${peak - k} ${floor - 31} ${peak} ${floor - 31}C${peak + q} ${floor - 31} ${hi - q} ${floor} ${hi + 8} ${floor}Z`} fill={`url(#slip-${ship.id})`} stroke="var(--ty-light)" strokeOpacity=".5" />}
          <path d={`M0 ${h - 21.500}H${w}`} stroke="var(--ty-line-2)" />
          {days.map((t) => <g key={t}><path d={`M${x(t)} ${h - 21.500}v4`} stroke="var(--ty-ink-4)" /><text x={x(t)} y={h - 4} textAnchor="middle" className="th-stop">{fmtDay(t)}</text></g>)}
          {log.map((l, i) => {
            const px = x(l.eta), last = i === log.length - 1, prev = i && x(log[i - 1].eta), right = px < w * 0.62
            return (
              <g key={i} data-tip={`${l.by}, ${fmtDay(l.on)}`}>
                {i > 0 && <path d={`M${prev} ${y(i - 1) + 5}C${prev} ${y(i) - 8} ${px} ${y(i - 1) + 8} ${px} ${y(i) - 6}`} fill="none" stroke={last ? "var(--ty-light)" : "var(--ty-ink-4)"} strokeWidth="1.800" />}
                {last && <path d={`M${px} ${y(i)}V${h - 22}`} stroke="var(--ty-light)" strokeDasharray={l.pending && !accepted ? "2 3" : undefined} strokeWidth="1.400" />}
                <circle cx={px} cy={y(i)} r={last ? 6 : 4} fill={last && !(l.pending && !accepted) ? "var(--ty-light)" : "var(--ty-raise)"} stroke={last ? "var(--ty-light)" : "var(--ty-ink-3)"} strokeWidth="1.800" />
                <text x={px + (right ? 12 : -12)} y={y(i) + 4} textAnchor={right ? "start" : "end"} className="th-slip-d" data-on={last || undefined}>{fmtDay(l.eta)}<tspan dx="6" className="th-stop">{l.why.length < 24 || !last ? l.why : ""}</tspan></text>
              </g>
            )
          })}
        </svg>
      )}
    </div>
  )
}
