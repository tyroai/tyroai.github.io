// Şantiye: adayın hattaki adımı, dükkânının yapım hâli. Arsa → temel → iskelet → duvar → ışığı bekleyen dükkân.
import { memo } from "react"
import { DEPTH as D, GROUND as G, RISE as R } from "./house.js"
import { Facade, Shop } from "./Shop.jsx"

const poly = (...p) => `M${p.map((q) => q.join(" ")).join("L")}Z`
const Frame = ({ w, h, children, top = 0 }) => <svg className="by-front by-site" viewBox={`-7 ${-h - 7 - top} ${w + 19} ${h + 19 + top}`} aria-hidden="true">{children}</svg>
const Base = ({ w, t }) => <><path d={poly([w - 1, 0], [w + D, -R], [w + 11, -R + 1], [w + 8, 8], [6, 8], [2, 0])} fill="url(#by-cast)" opacity={t > 1 ? 1 : 0.5} /><path d={poly([0, -t], [D, -t - R], [w + D, -t - R], [w, -t])} className="by-top" /><path d={poly([w, 0], [w + D, -R], [w + D, -t - R], [w, -t])} fill="url(#by-side)" /><rect y={-t} width={w} height={t} fill="url(#by-wall2)" /><path d={`M0 ${-t}H${w}`} className="by-edge" /></>
const Post = ({ x, h, back }) => <g transform={back ? `translate(${D} ${-R})` : undefined} opacity={back ? 0.55 : 1}><rect x={x} y={-h} width="2.600" height={h} fill="url(#by-wall1)" className="by-post" /><rect x={x + 2.6} y={-h} width="1" height={h} fill="url(#by-side)" /></g>
const Beam = ({ w, y, back }) => <g transform={back ? `translate(${D} ${-R})` : undefined} opacity={back ? 0.55 : 1}><rect y={y} width={w} height="2.600" fill="url(#by-wall0)" className="by-post" /><rect y={y + 2.6} width={w} height=".8" fill="url(#by-side)" /></g>
/** Şantiye tabelası: adayın adı okunacak büyüklükte; haritadaki küçük kopyada yazısız */
const Board = ({ x, name, y = -19, max = 50 }) => { const size = name ? Math.min(7.6, (max - 7) / (name.length * 0.55)) : 0, w = name ? Math.max(24, name.length * size * 0.56 + 8) : 22, h = name ? 12.5 : 10; return <g className="by-board"><path d={`M${x - w * 0.3} ${y + 16}v-16M${x + w * 0.3} ${y + 16}v-16`} className="by-stake" /><rect x={x - w / 2} y={y - h + 3} width={w} height={h} rx="1" className="by-plate2" />{name && <text x={x} y={y - 0.6} className="by-plot-name" style={{ fontSize: size }}>{name}</text>}</g> }
/** İskele: önden geçen ince borular */
const Scaffold = ({ w, h }) => { const n = Math.max(3, Math.round(w / 15)), xs = Array.from({ length: n }, (_, i) => -3 + ((w + 6) * i) / (n - 1)); return <g className="by-scaf"><path d={xs.map((x) => `M${x} 2V${-h}`).join("")} /><path d={`M-4 ${-h * 0.42}H${w + 4}M-4 ${-h * 0.82}H${w + 4}`} /><path d={`M${xs[0]} 1L${xs[1]} ${-h * 0.42}M${xs[n - 2]} ${-h * 0.42}L${xs[n - 1]} ${-h * 0.82}`} opacity=".6" /><path d={`M-4 ${-h * 0.42 - 0.9}H${w + 4}`} className="by-plank" /></g> }

export const Site = memo(function Site({ house, build = house.build, sign = true }) {
  const { w, h } = house
  if (build >= 4) return <Shop house={{ ...house, light: house.light, mix: [3, 5, 3, 4, 2, 2] }} sign={sign} />
  if (build === 0) return ( // arsa: ip çekili dört kazık ve küçük levha
    <Frame w={w} h={h}>
      <path d={poly([0, 0], [D + 4, -R - 4], [w + D, -R - 4], [w, 0])} className="by-plot" />
      <path d={`M0 -5L${D + 4} ${-R - 9}H${w + D}L${w} -5Z`} className="by-rope" />
      {[[0, 0], [D + 4, -R - 4], [w + D, -R - 4], [w, 0]].map(([x, y], i) => <path key={i} d={`M${x} ${y + 0.5}v-7`} className="by-stake" />)}
      <Board x={w / 2 + 4} name={sign && house.name} max={w + 6} />
    </Frame>)
  if (build === 1) return ( // temel ve filizler
    <Frame w={w} h={h}>
      <Base w={w} t={5} />
      {Array.from({ length: 5 }, (_, i) => <path key={i} d={`M${4 + ((w - 8) / 4) * i} -5v${-8 - (i % 2) * 3}m1.600 0v${8 + (i % 2) * 3}`} className="by-rebar" />)}
      <g transform={`translate(${w * 0.62} -5)`}>{[[0, 0], [6.4, 0], [12.8, 0], [3.2, -3.4], [9.6, -3.4], [6.4, -6.8]].map(([x, y], i) => <rect key={i} x={x - 6} y={y - 3} width="6" height="3" rx=".4" className="by-brick" />)}</g>
      <Board x={w * 0.5} name={sign && house.name} y={-22} max={w + 6} />
    </Frame>)
  if (build === 2) return ( // iskelet: kolon ve kiriş
    <Frame w={w} h={h}>
      <Base w={w} t={4} />
      <g transform="translate(0 -4)"><Post x={0} h={G - 6} back /><Post x={w - 3.6} h={G - 6} back /><Beam w={w} y={-G + 4} back /><Post x={0} h={G - 6} /><Post x={w * 0.36} h={G - 6} /><Post x={w - 3.6} h={G - 6} /><Beam w={w} y={-G + 4} /><Beam w={w} y={-17} /></g>
      <Scaffold w={w} h={G - 2} /><Board x={w / 2} name={sign && house.name} y={-G * 0.84 + 9} max={w - 2} />
    </Frame>)
  return ( // duvarlar bitti, camlar boş; ad, iskelenin önüne asılmış bezde
    <Frame w={w} h={h}>
      <Facade house={{ ...house, light: 0, mix: null, tone: 1 }} sign={false} /><Scaffold w={w} h={G - 1} />
      <g className="by-raw"><path d={`M4 ${-G + 0.4}v2M${w - 4} ${-G + 0.4}v2`} /><rect x="1.500" y={-G + 1} width={w - 3} height="11" rx=".8" />{sign && <text x={w / 2} y={-G + 9.1} fontSize={Math.min(8, (w - 8) / (house.name.length * 0.585))}>{house.name}</text>}</g>
    </Frame>)
})
