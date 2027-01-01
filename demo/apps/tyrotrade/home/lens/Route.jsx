// Rota şeridi: gemi su çizgisinde, yolun neresindeyse orada. Arkası mürekkep, önü ışık; dip kanalda sığ, açıkta derin.
import { useId } from "react"
import { useSize } from "@tyro/ui"
import { moment } from "../state/view.js"
import { posAt } from "../state/track.js"
import { fmtTime, fmtTons, HOUR } from "../state/time.js"
import { Hull } from "./Hull.jsx"
import { Vehicle } from "./Vehicle.jsx"

const H = 148, CUT = 20, WATER = 64, SCALE = 0.94, LONG = 150 * SCALE
const part = (t, a, b) => Math.min(1, Math.max(0, (t - a) / Math.max(1, b - a)))
/** Ambarların doluluğu: yüklerken dolar, boşaltırken iner */
export const fillAt = (s, t) => (s.stage === "open" && t <= s.ld ? 0 : t < s.loadEnd ? part(t, s.ld, s.loadEnd) : 1 - part(t, s.berthAt + 6 * HOUR, s.doneAt))

export function Route({ ship, now }) {
  const [box, { w }] = useSize()
  const id = `r${useId().replace(/[^a-z0-9]/gi, "")}`
  const at = moment.use((m) => m.at) ?? now
  const here = posAt(ship.segs, at, ship.knots), fill = fillAt(ship, at)
  const edge = LONG / 2 + 20
  const xs = [edge, w * 0.335, w * 0.59, w - edge - 46, w - edge, w - edge]
  const i = Math.min(4, Math.floor(here.s)), x = xs[i] + (xs[i + 1] - xs[i]) * (here.s - i)
  const kind = here.seg.kind, y = WATER - 37 + 5 + 10.5 * fill
  const anchored = kind === "wait" || (kind === "burn" && !here.seg.working), sailing = kind === "sail"
  const shallow = ship.way.gate.days > 0 ? 88 : 104, shallow2 = ship.way.sea.days > 0 ? 90 : 116
  const bed = `M0 80L14 82C${w * 0.14} 86 ${w * 0.2} 112 ${w * 0.25} 108S${w * 0.29} ${shallow} ${w * 0.335} ${shallow}S${w * 0.42} 118 ${w * 0.5} 116S${w * 0.55} ${shallow2} ${w * 0.59} ${shallow2}S${w * 0.68} 108 ${w * 0.74} 100S${w * 0.9} 84 ${w - 14} 82L${w} 80`
  const stops = [[4, "start", ship.from, 0], [w * 0.335, "middle", ship.way.gate.name, 1], [w * 0.59, "middle", ship.way.sea.name, 2], [w - 4, "end", ship.to, 3]]
  const close = here.s >= 3 ? 3 : Math.round(here.s)
  const tips = ship.parcels.map((p) => `${p.buyer}, ${fmtTons(p.tons)}`)
  const bow = x + LONG / 2 - 9
  return (
    <div ref={box} className="th-route" role="img" aria-label={`${ship.label}: ${here.place}, ${fmtTime(at)}`}>
      {w > 0 && (
        <svg width={w} height={H - CUT} viewBox={`0 ${CUT} ${w} ${H - CUT}`}>
          <defs>
            <linearGradient id={`${id}s`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--ty-light-hi)" stopOpacity=".5" /><stop offset=".55" stopColor="var(--ty-light)" stopOpacity=".16" /><stop offset="1" stopColor="var(--ty-light)" stopOpacity=".05" /></linearGradient>
            <linearGradient id={`${id}p`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--ty-ink)" stopOpacity=".15" /><stop offset="1" stopColor="var(--ty-ink)" stopOpacity=".025" /></linearGradient>
            <clipPath id={`${id}a`}><rect x="0" y="0" width={x} height={H} /></clipPath><clipPath id={`${id}b`}><rect x={x} y="0" width={w - x} height={H} /></clipPath>
            <clipPath id={`${id}c`}><rect x="0" y={WATER} width={w} height="40" /></clipPath>
          </defs>
          {/* rıhtımlar */}
          {[0, w - 13].map((q, k) => <g key={q}><path d={`M${q} ${WATER - 7}h13v34h-13z`} fill="var(--ty-ink-4)" opacity=".5" /><path d={`M${q} ${WATER - 7}h13`} stroke="var(--ty-ink-3)" strokeWidth="1.500" /><path d={`M${q + (k ? 3 : 10)} ${WATER - 8}v-3.500m-1.700 0h3.400`} stroke="var(--ty-ink-2)" strokeWidth="1.600" strokeLinecap="round" /></g>)}
          {sailing && <g stroke="var(--ty-light)" strokeLinecap="round" fill="none">{[0, 1, 2].map((k) => <path key={k} d={`M${x - LONG / 2 - 2 - k * 13} ${WATER + 3 + k * 2.500}h${-9 + k * 1.500}`} strokeWidth={1.600 - k * 0.3} opacity={0.75 - k * 0.2} />)}</g>}
          {anchored && <g fill="none" stroke="var(--ty-ink-2)" strokeWidth="1.100"><path d={`M${bow} ${WATER - 10}C${bow + 5} ${WATER + 8} ${bow + 10} ${WATER + 22} ${bow + 24} ${WATER + 31}`} strokeDasharray="2.200 1.800" /><path d={`M${bow + 24} ${WATER + 26}v9m-5-3.500q1 4 5 4t5-4`} strokeWidth="1.500" strokeLinecap="round" /></g>}
          {(kind === "load" || (here.s >= 4 && !here.after)) && <path d={here.s >= 4 ? `M${x + LONG / 2 - 3} ${WATER - 12}L${w - 10} ${WATER - 11}` : `M${x - LONG / 2 + 5} ${WATER - 13}L10 ${WATER - 11}`} stroke="var(--ty-ink-2)" strokeWidth="1" />}
          {stops.slice(1, 3).map(([sx, , , k]) => <path key={k} d={`M${sx} ${WATER + 5}V${(k === 1 ? shallow : shallow2) - 4}`} stroke={here.s >= k ? "var(--ty-ink-3)" : "var(--ty-light)"} strokeDasharray="1 3" strokeLinecap="round" strokeWidth="1.400" />)}
          <path d={`M14 ${WATER}H${x}`} stroke="var(--ty-ink)" strokeWidth="1.800" /><path d={`M${x} ${WATER}H${w - 14}`} stroke="var(--ty-light)" strokeWidth="1.800" />
          <g transform={`translate(${x - LONG / 2} ${y}) scale(${SCALE})`}>{ship.mode === "box" ? <Vehicle mode="box" cargo={ship.cargo} fill={fill} ghost={ship.stage === "open" && at <= ship.ld} /> : <Hull fill={fill} cargo={ship.cargo} parts={ship.parcels.map((p) => p.tons / ship.tons)} tips={tips} ghost={ship.stage === "open" && at <= ship.ld} />}</g>
          <path d={`${bed}V${WATER}H0Z`} fill={`url(#${id}p)`} clipPath={`url(#${id}a)`} /><path d={`${bed}V${WATER}H0Z`} fill={`url(#${id}s)`} clipPath={`url(#${id}b)`} />
          <path d={bed} fill="none" stroke="var(--ty-line-2)" />
          {stops.map(([sx, anchor, name, k]) => (
            <g key={k} data-tip={k === 1 || k === 2 ? name : undefined}>
              {(k === 1 || k === 2) && <circle cx={sx} cy={k === 1 ? shallow : shallow2} r="2.600" fill={here.s >= k ? "var(--ty-ink)" : "var(--ty-light)"} stroke="var(--ty-raise)" strokeWidth="1.200" />}
              <text x={sx} y={H - 9} textAnchor={anchor} className="th-stop" data-on={close === k || undefined}>{name}</text>
            </g>
          ))}
        </svg>
      )}
    </div>
  )
}
