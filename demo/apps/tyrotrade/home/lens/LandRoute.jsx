// Gemi dışının rota şeridi: tır yolda, tren rayda, uçak yayda. Arkası mürekkep, önü ışık; bariyer yükün beklediği sınır.
import { useSize } from "@tyro/ui"
import { moment } from "../state/view.js"
import { posAt } from "../state/track.js"
import { fmtTime } from "../state/time.js"
import { fillAt } from "./Route.jsx"
import { Vehicle } from "./Vehicle.jsx"

const H = 148, GROUND = 104, SCALE = 0.62, LONG = 150 * SCALE
const HILLS = [[0.02, 46], [0.13, 30], [0.24, 50], [0.37, 26], [0.5, 42], [0.62, 22], [0.76, 46], [0.88, 30], [0.98, 44]]

export function LandRoute({ ship, now }) {
  const [box, { w }] = useSize(), at = moment.use((m) => m.at) ?? now, here = posAt(ship.segs, at, ship.knots), air = ship.mode === "air", split = ship.at !== ship.to
  const edge = LONG / 2 + 6, xs = split ? [edge, w * 0.25, w * 0.44, w * 0.65, w * 0.65, w - edge] : [edge, w * 0.335, w * 0.6, w - edge, w - edge, w - edge]
  const i = Math.min(4, Math.floor(here.s)), x = xs[i] + (xs[i + 1] - xs[i]) * (here.s - i), ghost = ship.stage === "open" && at <= ship.ld, kind = here.seg.kind, moving = kind === "sail" || (kind === "deliver" && split)
  // Uçak yayın üstünde: yükselir, süzülür, iner
  const lift = (px) => (air ? 50 * Math.sin(Math.PI * Math.min(1, Math.max(0, (px - edge) / (w - 2 * edge || 1)))) ** 0.7 : 0), y = GROUND - lift(x), tilt = air ? (Math.atan2(lift(x - 4) - lift(x + 4), 8) * 180) / Math.PI * 0.8 : 0
  const path = (a, b) => (air ? Array.from({ length: 41 }, (_, k) => { const px = a + ((b - a) * k) / 40; return `${k ? "L" : "M"}${px.toFixed(1)} ${(GROUND - lift(px)).toFixed(1)}` }).join("") : `M${a} ${GROUND}H${b}`)
  const stops = [[4, "start", ship.from, 0, 0], [xs[1], "middle", ship.way.gate.name, 1], [xs[2], "middle", ship.way.sea.name, 2], ...(split ? [[xs[3], "middle", ship.at, 3]] : []), [w - 4, "end", ship.to, split ? 5 : 3]]
  const close = here.s >= 4.5 || (!split && here.s >= 3) ? stops.length - 1 : Math.min(stops.length - 1, Math.round(Math.min(here.s, 3)))
  return (
    <div ref={box} className="th-route" role="img" aria-label={`${ship.label}: ${here.place}, ${fmtTime(at)}`}>
      {w > 0 && <svg width={w} height={H - 14} viewBox={`0 14 ${w} ${H - 14}`}>
        {air ? <g fill="var(--ty-ink)" opacity=".055">{[[0.2, 52, 1], [0.52, 88, 1.3], [0.8, 44, 0.9]].map(([p, q, k]) => <path key={p} transform={`translate(${w * p} ${q}) scale(${k})`} d="M-26 0Q-27-8-17-8-14-17-4-15 3-22 11-14 23-15 23-6 30-5 29 0Z" />)}</g>
          : <path d={`M0 ${GROUND}${HILLS.map(([p, h], k, a) => { const [q, g] = a[k - 1] ?? [-0.08, 24], mid = ((p + q) / 2) * w; return `${k ? "" : `L0 ${GROUND - 34}`}C${mid} ${GROUND - g} ${mid} ${GROUND - h} ${p * w} ${GROUND - h}` }).join("")}L${w} ${GROUND - 40}V${GROUND}Z`} fill="var(--ty-ink)" opacity=".05" />}
        {ship.mode === "rail" && <path d={`M8 ${GROUND + 4}H${w - 8}`} stroke="var(--ty-ink-4)" strokeWidth="4" strokeDasharray="2 7" opacity=".7" />}
        {ship.mode === "truck" && <path d={`M0 ${GROUND + 4.500}H${w}`} stroke="var(--ty-ink)" strokeWidth="9" opacity=".07" />}
        {moving && !air && <g stroke="var(--ty-light)" strokeLinecap="round" strokeWidth="1.500">{[0, 1, 2].map((k) => <path key={k} d={`M${x - LONG / 2 - 5 - (k % 2) * 6} ${GROUND - 8 - k * 7}h${-11 + k * 2}`} opacity={0.75 - k * 0.2} />)}</g>}
        <path d={path(8, x)} fill="none" stroke="var(--ty-ink)" strokeWidth="1.800" strokeLinecap="round" /><path d={path(x, w - 8)} fill="none" stroke="var(--ty-light)" strokeWidth="1.800" strokeLinecap="round" strokeDasharray={air ? "1 5" : undefined} />
        {stops.map(([sx, , name, k], n) => <circle key={k} cx={n === 0 ? 8 : n === stops.length - 1 ? w - 8 : sx} cy={n === 0 || n === stops.length - 1 ? GROUND : GROUND - lift(sx)} r="2.800" fill={here.s >= k ? "var(--ty-ink)" : "var(--ty-light)"} stroke="var(--ty-raise)" strokeWidth="1.300" data-tip={name} />)}
        {split && <g stroke={kind === "wait" || kind === "burn" ? "var(--ty-bad)" : "var(--ty-ink-3)"} strokeWidth="2" strokeLinecap="round"><path d={`M${xs[3] + LONG / 2 + 7} ${GROUND - 1}v-19`} /><path d={here.s >= 4 ? `M${xs[3] + LONG / 2 + 7} ${GROUND - 18}l-9-15` : `M${xs[3] + LONG / 2 + 7} ${GROUND - 17}h-15`} strokeDasharray="4 2.500" /></g>}
        <g transform={`translate(${x} ${y}) rotate(${tilt}) scale(${SCALE}) translate(-75 ${air ? -28 : -46})`}><Vehicle mode={ship.mode} cargo={ship.cargo} fill={fillAt(ship, at)} ghost={ghost} /></g>
        {stops.map(([sx, anchor, name, k], n) => <text key={k} x={sx} y={H - 9} textAnchor={anchor} className="th-stop" data-on={close === n || undefined}>{name}</text>)}
      </svg>}
    </div>
  )
}
