// Taşıtların işaretleri: haritada kuşbakışı (Deck), listede yandan (Mark), süzgeçte tek çizgi (ModeIcon). Gövde mürekkep, yük kendi renginde.
import { MODE_PATH } from "./state/modes.js"
import { cargoTone } from "./lens/Hull.jsx"

const OUT = {
  ship: "M-11.500-3.800H4.500Q9.800-3.300 12.500 0 9.800 3.300 4.500 3.800H-11.500Q-12.600 0-11.500-3.800Z",
  box: "M-12.500-4H6Q11-3.500 13.500 0 11 3.500 6 4H-12.500Q-13.500 0-12.500-4Z",
  truck: "M-12-3.700H4.800V-3.200H9.300Q12-3.200 12-1V1Q12 3.200 9.300 3.200H4.800V3.700H-12Z",
  rail: "M-14-3.100H-5.800V-.8H-4.800V-3.100H3.400V-.8H4.400V-3.100H9.500Q13.300-2.800 13.800 0 13.300 2.800 9.500 3.100H4.400V.8H3.400V3.100H-4.800V.8H-5.800V3.100H-14Z",
  air: "M14 0Q12.600-1.700 9-1.800H3.200L-3.600-9.600H-6.400L-2.800-1.800H-9L-11.400-4.800H-13.200L-12.200 0-13.200 4.800H-11.400L-9 1.800H-2.800L-6.400 9.600H-3.600L3.200 1.800H9Q12.600 1.700 14 0Z",
}
const Load = ({ mode, tone }) => mode === "ship" ? <><path d="M-10.400-2.400h3.200v4.800h-3.200z" className="td-kopru" />{[-5.600, -1.700, 2.200].map((x) => <rect key={x} x={x} y="-2.100" width="3" height="4.200" rx=".6" fill={tone} />)}</>
  : mode === "box" ? <><path d="M-11.600-2.600h2.200v5.200h-2.200z" className="td-kopru" />{[-8.300, -4.700, -1.100, 2.500].flatMap((x, i) => [-2.600, 0.300].map((y, k) => <rect key={`${x}${y}`} x={x} y={y} width="3.100" height="2.300" rx=".3" fill={tone} opacity={(i + k) % 2 ? 0.62 : 1} />))}</>
  : mode === "truck" ? <><rect x="-11" y="-2.700" width="14.600" height="5.400" rx=".7" fill={tone} /><path d="M8.300-2.300h1.600v4.600h-1.600z" className="td-kopru" /></>
  : mode === "rail" ? <><rect x="-13.200" y="-2.200" width="6.600" height="4.400" rx=".5" fill={tone} /><rect x="-4" y="-2.200" width="6.600" height="4.400" rx=".5" fill={tone} /><path d="M9.300-1.900h1.500v3.800H9.300z" className="td-kopru" /></>
  : <><rect x="-7" y="-.9" width="15" height="1.800" rx=".9" fill={tone} /><path d="M10.200-1h1.300v2h-1.300z" className="td-kopru" /></>
/** Kuşbakışı, burnu sağda */
export const Deck = ({ mode = "ship", tone, ghost }) => <g className="td-deck" data-ghost={ghost || undefined}><path d={OUT[mode]} />{!ghost && <Load mode={mode} tone={tone} />}</g>

const wheel = (x, y = 23.400, r = 2) => <circle key={x} cx={x} cy={y} r={r} className="td-im-t" />
function Side({ mode, tone, bare }) {
  const fill = bare ? "none" : tone
  if (mode === "ship") return <>{!bare && <path d="M6.800 17.500v-7h4.200v7z" className="td-im-k" />}{[12.200, 17.400, 22.600].map((x) => <path key={x} d={`M${x} 17.500v-3.400q2.300-2.600 4.600 0v3.400z`} fill={fill} className="td-im-y" />)}<path d="M5.500 17.500h23.500l-2.800 5.600q-.5 1-1.700 1H9.300q-1.200 0-1.700-1z" className="td-im-g" /></>
  if (mode === "box") return <><rect x="5" y="10.500" width="24" height="13.500" rx="1.500" fill={fill} className="td-im-y" /><path d="M9 13.500v7.500M13 13.500v7.500M17 13.500v7.500M21 13.500v7.500M25 13.500v7.500" className="td-im-c" /><path d="M5 12q0-1.500 1.500-1.500h21q1.500 0 1.500 1.500v.500H5zM5 22h24v.500q0 1.500-1.500 1.500h-21Q5 24 5 22.500z" className="td-im-g" /></>
  if (mode === "truck") return <><rect x="4.500" y="10" width="16.500" height="10.500" rx="1.200" fill={fill} className="td-im-y" /><path d="M22 13h4.300q.7 0 1.100.6l2.100 3.300q.3.400.3 1V22H22zM4.500 20.500H22V22H4.500z" className="td-im-g" />{!bare && <path d="M24 14.800h2l1.600 2.600H24z" className="td-im-p" />}{[9, 13.500, 26].map((x) => wheel(x))}</>
  if (mode === "rail") return <><rect x="4.500" y="12.500" width="11" height="8" rx="1" fill={fill} className="td-im-y" /><path d="M17 10h7.500q4.700.3 5 6v4.500q0 1-1 1H17zM4.500 20.500h11v1h-11zM15.500 18.500H17V20h-1.500z" className="td-im-g" />{!bare && <path d="M24 12.500q2.600.4 3 3.700h-3zM19 12.500h3v3.700h-3z" className="td-im-p" />}{[7.500, 12.500, 20, 26].map((x) => wheel(x, 23, 1.500))}<path d="M4 25.500h26" className="td-im-c" /></>
  return <><path d="M7 15.500L5 9.500h3l4.500 6zM5.500 17.500q0-2 2.500-2h14.500q4.700 0 7 3-1.500 2.500-6 2.500H9q-3 0-3.500-3.500z" className="td-im-g" /><path d="M14 18.800h7.500l-7 6.200h-3z" fill={fill} className="td-im-y" />{!bare && <path d="M25 16.300q1.600.5 2.500 1.500H25z" className="td-im-p" />}</>
}
/** Listedeki küçük taşıt: ambarı, kasası ya da kutusu yükün renginde */
export const Mark = ({ s, size = 34 }) => <svg className="td-im" width={size} height={size} viewBox="0 0 34 34" aria-hidden="true" data-bos={s.stage === "open" || undefined}><rect width="34" height="34" rx="9" className="td-im-z" /><Side mode={s.mode} tone={cargoTone(s.cargo)} bare={s.stage === "open"} /></svg>

export const ModeIcon = ({ mode, size = 17 }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.600" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{MODE_PATH[mode].split(/(?<=z)(?=M)/).map((d) => <path key={d} d={d} />)}</svg>
