// Dükkân cephesi: mimari maket. Işık soldan gelir, duvar kâğıt, cam koyu; içerideki ışık bayinin puanıdır.
import { memo } from "react"
import { DEPTH as D, FLOOR, GROUND, panes, RISE as R } from "./house.js"
import "./shop.css"

/** Bütün cephelerin ortak malzemesi: sayfada bir kez */
export const ShopDefs = () => (
  <svg className="by-defs" width="0" height="0" aria-hidden="true">
    <defs>
      {[0, 1, 2, 3].map((i) => <linearGradient key={i} id={`by-wall${i}`} x1="0" y1="0" x2=".5" y2="1"><stop offset="0" style={{ stopColor: `var(--by-w${i}a)` }} /><stop offset="1" style={{ stopColor: `var(--by-w${i}b)` }} /></linearGradient>)}
      <linearGradient id="by-side" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style={{ stopColor: "var(--by-side-a)" }} /><stop offset="1" style={{ stopColor: "var(--by-side-b)" }} /></linearGradient>
      <linearGradient id="by-glass" x1="0" y1="0" x2=".7" y2="1"><stop offset="0" style={{ stopColor: "var(--by-glass-a)" }} /><stop offset=".45" style={{ stopColor: "var(--by-glass-b)" }} /><stop offset="1" style={{ stopColor: "var(--by-glass-c)" }} /></linearGradient>
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const k = i / 7; return <radialGradient key={i} id={`by-lit${i}`} cx=".5" cy="-.04" r={0.5 + k * 0.95}><stop offset="0" style={{ stopColor: "var(--by-hot)" }} stopOpacity={0.55 + k * 0.45} /><stop offset={0.12 + k * 0.34} style={{ stopColor: "var(--by-warm)" }} stopOpacity={0.62 + k * 0.38} /><stop offset={0.42 + k * 0.4} style={{ stopColor: "var(--by-deep)" }} stopOpacity={0.4 + k * 0.6} /><stop offset="1" style={{ stopColor: "var(--by-deep)" }} stopOpacity={k ** 2} /></radialGradient> })}
      <linearGradient id="by-pane" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style={{ stopColor: "var(--by-hot)" }} /><stop offset="1" style={{ stopColor: "var(--by-warm)" }} /></linearGradient>
      <linearGradient id="by-spill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style={{ stopColor: "var(--by-warm)" }} stopOpacity=".95" /><stop offset=".55" style={{ stopColor: "var(--by-warm)" }} stopOpacity=".38" /><stop offset="1" style={{ stopColor: "var(--by-warm)" }} stopOpacity="0" /></linearGradient>
      <radialGradient id="by-bloom"><stop offset="0" style={{ stopColor: "var(--by-warm)" }} stopOpacity=".7" /><stop offset=".5" style={{ stopColor: "var(--by-warm)" }} stopOpacity=".2" /><stop offset="1" style={{ stopColor: "var(--by-warm)" }} stopOpacity="0" /></radialGradient>
      <linearGradient id="by-cast" x1="0" y1="0" x2="1" y2=".25"><stop offset="0" stopColor="rgb(12 10 22)" stopOpacity=".34" /><stop offset="1" stopColor="rgb(12 10 22)" stopOpacity="0" /></linearGradient>
      <linearGradient id="by-drop" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="rgb(12 10 22)" stopOpacity=".42" /><stop offset="1" stopColor="rgb(12 10 22)" stopOpacity="0" /></linearGradient>
      <pattern id="by-slat" width="4" height="2.4" patternUnits="userSpaceOnUse"><rect width="4" height="2.4" style={{ fill: "var(--by-slat-a)" }} /><rect width="4" height=".7" style={{ fill: "var(--by-slat-b)" }} /><rect y="2" width="4" height=".4" style={{ fill: "var(--by-slat-c)" }} /></pattern>
      <pattern id="by-tent" width="7" height="8" patternUnits="userSpaceOnUse"><rect width="7" height="8" style={{ fill: "var(--by-tent-a)" }} /><rect width="3.5" height="8" style={{ fill: "var(--by-tent-b)" }} /></pattern>
    </defs>
  </svg>
)

const poly = (...p) => `M${p.map((q) => q.join(" ")).join("L")}Z`
/** Çatı: kornişli, düz, beşik, kemerli */
function Roof({ kind, w, b, wall }) {
  if (kind === 2) {
    const g = Math.min(15, w * 0.24), m = w / 2
    return <><path d={poly([m, -b - g], [m + D, -b - g - R], [w + 2 + D, -b - R], [w + 2, -b])} className="by-tile" /><path d={poly([-2, -b], [m, -b - g], [w + 2, -b])} fill={wall} /><path d={`M-2.400 ${-b}L${m} ${-b - g}L${w + 2.4} ${-b}`} className="by-rim" strokeWidth="1.5" /><circle cx={m} cy={-b - g * 0.42} r="1.9" fill="url(#by-glass)" /></>
  }
  if (kind === 3) return <><path d={`M${D} ${-b - R}Q${w / 2 + D} ${-b - 12 - R} ${w + D} ${-b - R}L${w} ${-b}Z`} fill="url(#by-side)" /><path d={`M0 ${-b + 0.2}V${-b - 1.6}Q${w / 2} ${-b - 12} ${w} ${-b - 1.6}V${-b + 0.2}Z`} fill={wall} /><path d={`M-1 ${-b - 1.6}Q${w / 2} ${-b - 12.4} ${w + 1} ${-b - 1.6}`} className="by-rim" strokeWidth="1.3" /></>
  const o = kind ? 0.6 : 2, t = kind ? 2.5 : 4
  return <><path d={poly([-o, -b - t], [-o + D, -b - t - R], [w + o + D, -b - t - R], [w + o, -b - t])} className="by-top" /><path d={poly([w + o, -b - t], [w + o + D, -b - t - R], [w + o + D, -b - R], [w + o, -b])} fill="url(#by-side)" /><rect x={-o} y={-b - t} width={w + 2 * o} height={t} fill={wall} /><path d={`M${-o} ${-b - t}H${w + o}`} className="by-edge" /><rect x="0" y={-b} width={w} height="1.8" fill="url(#by-drop)" /></>
}

/** Üst kat penceresi */
function Pane({ p, kind, y }) {
  const w = kind === 1 ? 9.4 : 7, h = kind === 1 ? 10 : 12.5, x = p.x - w / 2, top = kind === 0 ? `M${x} ${y}v${-h + 3}q0-3 ${w / 2}-3t${w / 2} 3v${h - 3}Z` : `M${x} ${y}v${-h}h${w}v${h}Z`
  return (
    <g>
      <path d={top} className="by-frame" fill="url(#by-glass)" />
      {p.on && <path d={top} fill="url(#by-pane)" className="by-on" style={{ "--k": p.r }} />}
      <path d={kind === 1 ? `M${x + w / 2} ${y}v${-h}` : `M${x + w / 2} ${y}v${-h + 0.4}M${x} ${y - h * 0.52}h${w}`} className="by-bar" />
      <path d={`M${x - 0.8} ${y + 0.5}h${w + 1.6}`} className="by-sill" />
      {kind === 3 && <path d={`M${x - 1} ${y - 3.6}h${w + 2}M${x} ${y}v-3.600m1.750 3.600v-3.600m1.750 3.600v-3.600m1.750 3.600v-3.600m1.750 3.600v-3.600`} className="by-rail" />}
    </g>
  )
}

/** Vitrinin içi: altı paketin karışımı, ışığın önünde siluet */
const Goods = ({ x, w, mix }) => { const top = Math.max(...mix, 1), cell = w / 6; return <g className="by-goods">{mix.map((n, i) => n > 0 && <rect key={i} x={x + cell * i + cell * 0.16} width={cell * 0.68} y={-4.6 - 2.5 - (n / top) * 11} height={2.5 + (n / top) * 11} rx=".5" />)}</g> }

/** Yalnız çizim (svg kabı olmadan): şantiye de bunu kullanır */
export function Facade({ house, sign = true, children }) {
  const { w, up, kind, tone, light, shut, bud, fresh, note, mix, name, h } = house, b = GROUND + up * FLOOR, wall = `url(#by-wall${tone})`
  const right = kind % 2 === 0, dw = 11.5, dx = right ? w - dw - 4 : 4, vx = right ? 4 : dw + 6.5, vw = w - dw - 10.5, vt = 29.5
  const lit = `url(#by-lit${Math.round(light * 7)})`, dark = kind === 0 || kind === 3, size = Math.min(8.4, (w - 9) / (name.length * 0.585))
  return (
    <g style={{ "--l": light }}>
      {light > 0 && <ellipse className="by-bloom" cx={w / 2} cy={-16} rx={w * 0.78} ry="34" fill="url(#by-bloom)" />}
      <path d={poly([w - 1, 0], [w + D, -R], [w + 11, -R + 1], [w + 8, 8], [6, 8], [2, 0])} fill="url(#by-cast)" />
      <path d={poly([w, 0], [w + D, -R], [w + D, -b - R], [w, -b])} fill="url(#by-side)" />
      <rect y={-b} width={w} height={b} fill={wall} />
      <Roof kind={kind} w={w} b={b} wall={wall} />
      <path d={`M.4 0V${-b}`} className="by-edge" />
      {up > 0 && panes(house).map((p) => <Pane key={p.k} p={p} kind={kind} y={-GROUND - 4.2 - (up - 1 - p.row) * FLOOR} />)}
      {up > 0 && Array.from({ length: up }, (_, k) => <rect key={k} y={-GROUND - k * FLOOR - 1} width={w} height="1.5" className="by-belt" />)}
      {/* vitrin ve kapı */}
      <rect x={vx} y={-vt} width={vw} height={vt - 4} className="by-frame" fill="url(#by-glass)" />
      <rect x={dx} y={-vt} width={dw} height={vt} className="by-frame" fill="url(#by-glass)" />
      <g className="by-inside"><rect x={vx} y={-vt} width={vw} height={vt - 4} fill={lit} /><rect x={dx} y={-vt} width={dw} height={vt} fill={lit} /></g>
      {mix && <Goods x={vx + 1} w={vw - 2} mix={mix} />}
      <path d={`M${vx + vw * 0.16} ${-vt}l${vw * 0.22} 0l${-vw * 0.2} ${vt - 4}l${-vw * 0.14} 0z`} className="by-sheen" />
      <path d={`M${vx + vw / 2} ${-vt}v${vt - 4}M${dx + 1.8} ${-9}h${dw - 3.6}v7h${-dw + 3.6}z`} className="by-bar" /><circle cx={right ? dx + 2 : dx + dw - 2} cy={-13} r=".7" className="by-knob" />
      <rect y="-4" x={vx - 1} width={vw + 2} height="1.200" className="by-belt" />
      {shut > 0 && <g className="by-shut"><rect x={vx} y={-vt} width={vw} height={(vt - 4) * shut} fill="url(#by-slat)" /><rect x={vx} y={-vt + (vt - 4) * shut - 1.2} width={vw} height="1.500" className="by-shut-bar" /><rect x={dx} y={-vt} width={dw} height={vt * (shut + 0.08)} fill="url(#by-slat)" /><rect x={dx} y={-vt + vt * (shut + 0.08) - 1.2} width={dw} height="1.500" className="by-shut-bar" /></g>}
      {note != null && <g className="by-note" transform={`translate(${dx + 2.4} -23) rotate(-4)`}><rect width="6.8" height="7.6" rx=".3" /><text x="3.4" y="5.500">{note}</text></g>}
      {/* tente: camın üstüne gölge düşürür */}
      {kind !== 1 && <><rect x="2" y={-vt} width={w - 4} height="5" fill="url(#by-drop)" opacity=".7" /><path d={kind === 3 ? `M2 ${-vt - 3.4}h${w - 4}l2.500 6.200h${-w - 1}z` : `M2 ${-vt - 3.4}h${w - 4}l2.500 5.200${Array.from({ length: Math.round(w / 7) }, () => `q${-(w + 1) / Math.round(w / 7) / 2} 3 ${-(w + 1) / Math.round(w / 7)} 0`).join("")}z`} fill={kind === 0 ? "url(#by-tent)" : "var(--by-tent-b)"} className="by-tent" /></>}
      {/* tabela */}
      {sign && <g className="by-sign" data-dark={dark || undefined}>
        {dark && <rect x="2.500" y={-GROUND + 1} width={w - 5} height="10.400" rx={kind === 3 ? 5.2 : 0.8} />}
        {kind === 2 && <rect x="2.500" y={-GROUND + 1} width={w - 5} height="10.400" rx=".8" className="by-plate" />}
        <text x={w / 2} y={-GROUND + 6.4 + size * 0.34} fontSize={size}>{name}</text>
      </g>}
      {light > 0 && <path className="by-spill" d={poly([vx - 1, 0], [vx + vw + 1, 0], [vx + vw + 7, 11], [vx - 6, 11])} fill="url(#by-spill)" />}
      {bud > 0 && <Bud x={right ? 1 : w - 3} k={bud} />}
      {fresh && <Bunting w={w} y={-h - 6} />}
      {children}
    </g>
  )
}
export const Shop = memo(function Shop({ house, className = "", ...rest }) {
  const { w, h } = house
  return <svg className={`by-front ${className}`} viewBox={`-7 ${-h - 7} ${w + 19} ${h + 19}`} aria-hidden="true"><Facade house={house} {...rest} /></svg>
})

/** Erguvan fidanı: ilk yenilemesi gelmemiş bayi; yaşı kadar boylu, uçları tomurcuk */
const Bud = ({ x, k }) => { const t = 9 + k * 9; return <g className="by-bud" transform={`translate(${x} 3.500)`}><ellipse cx="2" cy=".6" rx="4.500" ry="1.200" className="by-bud-cast" /><path d={`M0 ${-3.5}Q-.4 ${-t * 0.6} .6 ${-t}M-.1 ${-t * 0.5}q2.600-1.500 3-4M0 ${-t * 0.42}q-2.800-1-3.200-3.600`} className="by-stem" /><path d="M-2.600-4h5.200l-.8 4.400h-3.600z" className="by-pot" />{[[0.6, -t - 0.6, 1.7], [3.1, -t * 0.5 - 4.4, 1.45], [-3.3, -t * 0.42 - 4, 1.35], [-0.4, -t * 0.74, 1.05], [1.6, -t * 0.86, 0.95]].map(([a, b, r], i) => <circle key={i} cx={a} cy={b} r={r} />)}</g> }
/** Açılış flamaları: son dört ayda açılan */
const Bunting = ({ w, y }) => { const n = Math.max(5, Math.round(w / 8)), sag = (t) => 4 * t * (1 - t) * 5; return <g className="by-flags"><path d={`M-1 ${y + 9}V${y - 1}M${w + 1} ${y + 9}V${y - 1}M-1 ${y}Q${w / 2} ${y + 10} ${w + 1} ${y}`} />{Array.from({ length: n }, (_, i) => { const t = (i + 0.5) / n, x = -1 + t * (w + 2), q = y + sag(t); return <path key={i} data-odd={i % 2 || undefined} d={`M${x - 1.9} ${q}h3.800l-1.900 4.200z`} /> })}</g> }
