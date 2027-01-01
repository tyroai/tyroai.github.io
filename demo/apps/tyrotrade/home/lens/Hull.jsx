// Dökme yük gemisinin yandan kesiti: ambarlar yüke göre dolar, yüklü gemi suya gömülür. 150 x 46 birim, burun sağda.
import { memo, useId } from "react"
import { CARGO } from "@/lib/fixtures/sets"

/** Yükün kendi rengi: kaolin beyaz, bentonit kum, klinker gri… */
const STUFF = { "Soda Ash": "#eef1f4", Kaolin: "#efe6d8", "White Cement": "#e6e9ea", Clinker: "#9a9da4", Ilmenite: "#737987", Bentonite: "#cfb188", Barite: "#d9cbb6", Talc: "#e2eadf", Feldspar: "#e6c8b8", "Wood Pellets": "#bd8c58", "Zircon Sand": "#dcb984", "Glaze Frit": "#a9cfd6", "Ceramic Pigment": "#c8593b", "Cobalt Oxide": "#3d4f8f" }
export const cargoTone = (cargo) => CARGO[cargo]?.tone ?? STUFF[cargo] ?? "#ddd6c8"
const HOLDS = [28, 49, 70, 91, 112], BODY = "M3 13L3.500 20Q4 30 12 34L16 39H130Q143 39.500 147 35.500Q149 32.500 142 30.500L150 11.500L137 12.500L136.500 17H25V13Z"
const hold = (x) => `M${x} 19H${x + 19}V31L${x + 15} 36H${x + 4}L${x} 31Z`

/** fill: 0…1 dolu ambar · parts: bölünen yükün payları · draught 0…1: suya gömülme (çizen verir) */
export const Hull = memo(function Hull({ fill = 1, cargo, parts = [1], tips, ghost }) {
  const id = `h${useId().replace(/[^a-z0-9]/gi, "")}`
  const tone = cargoTone(cargo)
  const cut = parts.length > 1 ? Math.max(1, Math.min(4, Math.round(parts[0] * 5))) : 5
  const top = 36 - 16 * fill
  if (ghost) return <g fill="none" stroke="var(--ty-ink-3)" strokeWidth="1" strokeDasharray="2.500 3"><path d={BODY} /><path d="M8 13V3H20V13M28 17H134" />{HOLDS.map((x) => <path key={x} d={hold(x)} opacity=".55" />)}</g>
  return (
    <g>
      <defs>
        <linearGradient id={`${id}b`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#4a4e5c" /><stop offset=".22" stopColor="#262933" /><stop offset="1" stopColor="#0c0d12" /></linearGradient>
        <linearGradient id={`${id}w`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fdfdfe" /><stop offset="1" stopColor="#c3c7d1" /></linearGradient>
        <linearGradient id={`${id}c`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".55" /><stop offset=".5" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".3" /></linearGradient>
        {HOLDS.map((x) => <clipPath key={x} id={`${id}${x}`}><path d={hold(x)} /></clipPath>)}
      </defs>
      {/* vinçler, bacalar, köprüüstü */}
      <g stroke="#6b7080" strokeWidth="1.300" strokeLinecap="round">{[48, 69.500, 90.500, 111.500].map((x) => <path key={x} d={`M${x} 16V5.500L${x + 13} 9.500`} fill="none" />)}</g>
      <path d="M5 13V6.500H9V13Z" fill="#343845" /><path d="M9 13V2.500H20V4.500H23V6.500H21V13Z" fill={`url(#${id}w)`} stroke="#8d92a1" strokeWidth=".4" />
      <path d="M10.500 5.200H22M10.500 8H19.500M10.500 10.500H19.500" stroke="#3b4050" strokeWidth=".9" />
      <path d={BODY} fill={`url(#${id}b)`} className="th-hull" /><path d="M3 13.400H25V17.400H136.800L137.300 12.900L149.700 11.900" fill="none" stroke="#fff" strokeOpacity=".38" strokeWidth=".8" />
      {HOLDS.map((x, i) => (
        <g key={x} data-tip={tips?.[i < cut ? 0 : 1]}>
          <path d={`M${x + 1.500} 17V15.200H${x + 17.500}V17`} fill="#565b69" />
          <path d={hold(x)} fill="#07080c" /><g clipPath={`url(#${id}${x})`}>
            {fill > 0.01 && <><path d={`M${x} 37V${top + 1.800}Q${x + 9.500} ${top - 2} ${x + 19} ${top + 1.800}V37Z`} fill={tone} opacity={i < cut ? 1 : 0.52} /><path d={`M${x} 37V${top + 1.800}Q${x + 9.500} ${top - 2} ${x + 19} ${top + 1.800}V37Z`} fill={`url(#${id}c)`} /></>}
          </g>
          <path d={hold(x)} fill="none" stroke="#000" strokeOpacity=".5" strokeWidth=".7" />
        </g>
      ))}
    </g>
  )
}, (a, b) => a.fill === b.fill && a.cargo === b.cargo && a.ghost === b.ghost && a.tips?.join() === b.tips?.join() && a.parts?.join() === b.parts?.join())
