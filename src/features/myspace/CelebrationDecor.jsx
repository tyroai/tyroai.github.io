import { useId } from "react"
import { mascotColorsForPalette } from "@/components/brand/mascot/mascotPalette"
import { usePalette } from "@/hooks/usePalette"
import { cn } from "@/lib/utils"
import { mix } from "./lib/colorMix"

/** Kutlama gününde kartın köşelerindeki balonlar ve ışıltı (`CelebrationOrb` ile aynı CSS). */

function Balloon({ id, cx, cy, rx, ry, rot, color, delay }) {
  return (
    <g className="celo-float" style={{ animationDelay: `${delay}s` }}>
      <g transform={`rotate(${rot} ${cx} ${cy})`}>
        <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={`url(#${id})`} />
        <path
          d={`M${cx - 6} ${cy + ry - 2}L${cx + 6} ${cy + ry - 2}L${cx + 4} ${cy + ry + 8}L${cx - 4} ${cy + ry + 8}Z`}
          fill={mix(color, "#000000", 0.25)}
        />
        <ellipse
          cx={cx - rx * 0.36}
          cy={cy - ry * 0.4}
          rx={rx * 0.2}
          ry={ry * 0.3}
          transform={`rotate(-22 ${cx - rx * 0.36} ${cy - ry * 0.4})`}
          fill="#ffffff"
          opacity=".6"
        />
        <ellipse
          cx={cx - rx * 0.08}
          cy={cy - ry * 0.74}
          rx={rx * 0.07}
          ry={ry * 0.05}
          fill="#ffffff"
          opacity=".85"
        />
      </g>
    </g>
  )
}

function NumberBalloon({ uid, years, x, y, delay }) {
  const digits = String(years)
  const big = digits.length > 1
  const size = big ? 104 : 150
  return (
    <g className="celo-float" style={{ animationDelay: `${delay}s` }}>
      <g transform={`rotate(9 ${x} ${y})`}>
        <text
          x={x}
          y={y + size * 0.36}
          textAnchor="middle"
          fontSize={size}
          fontWeight="900"
          fontFamily="Inter Variable, Inter, system-ui, sans-serif"
          letterSpacing="-6"
          fill={`url(#${uid}-foil)`}
          stroke="#9a6a08"
          strokeWidth="5"
          strokeLinejoin="round"
          paintOrder="stroke"
        >
          {digits}
        </text>
        <text
          x={x - 4}
          y={y + size * 0.36 - 4}
          textAnchor="middle"
          fontSize={size}
          fontWeight="900"
          fontFamily="Inter Variable, Inter, system-ui, sans-serif"
          letterSpacing="-6"
          fill="none"
          stroke="#fff8dc"
          strokeOpacity=".55"
          strokeWidth="2"
        >
          {digits}
        </text>
      </g>
    </g>
  )
}

function StarBalloon({ uid, x, y, r, delay }) {
  const pts = []
  for (let i = 0; i < 10; i += 1) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5
    const rr = i % 2 ? r * 0.48 : r
    pts.push(`${(x + Math.cos(a) * rr).toFixed(1)},${(y + Math.sin(a) * rr).toFixed(1)}`)
  }
  return (
    <g className="celo-float" style={{ animationDelay: `${delay}s` }}>
      <g transform={`rotate(-12 ${x} ${y})`}>
        <polygon
          points={pts.join(" ")}
          fill={`url(#${uid}-foil)`}
          stroke="#9a6a08"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        <polygon
          points={pts.join(" ")}
          fill="none"
          stroke="#fff8dc"
          strokeOpacity=".5"
          strokeWidth="1.5"
          strokeLinejoin="round"
          transform={`translate(-2 -2)`}
        />
      </g>
    </g>
  )
}

export function CelebrationDecor({ scene, years = null }) {
  const { palette } = usePalette()
  const [, b, c] = mascotColorsForPalette(palette)
  const uid = `celd${useId().replace(/[^a-zA-Z0-9]/g, "")}`
  const g = (k) => `${uid}-${k}`
  const cake = scene !== "anniversary"
  // Rakam balonu yalnız İKİSİ AYNI GÜNDE: yıl dönümünde yıl zaten plakette
  // yazıyor, köşede bir daha yazmak aynı rakamı iki kez söylemek olurdu.
  const number = scene === "both" && Number.isFinite(years) && years >= 1 && years <= 99
  const grad = (id, col) => (
    <radialGradient id={id} cx="35%" cy="30%" r="78%">
      <stop offset="0" stopColor={mix(col, "#ffffff", 0.5)} />
      <stop offset=".55" stopColor={col} />
      <stop offset="1" stopColor={mix(col, "#000000", 0.32)} />
    </radialGradient>
  )
  const foil = (
    <linearGradient id={g("foil")} x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stopColor="#fff3c0" />
      <stop offset=".3" stopColor="#f6c54a" />
      <stop offset=".55" stopColor="#fff0b0" />
      <stop offset=".78" stopColor="#d99b1c" />
      <stop offset="1" stopColor="#b47a0c" />
    </linearGradient>
  )
  // Her balon kendi küçük SVG'sinde; ip kartın alt kenarına iner.
  const balloonSvg = (id, col, rot, delay) => (
    <svg viewBox="0 0 100 220" className="celd-svg">
      <defs>{grad(g(id), col)}</defs>
      <g className="celo-float" style={{ animationDelay: `${delay}s` }}>
        <path d="M50 118C40 150 62 172 50 220" className="celo-string" />
        <Balloon id={g(id)} cx={50} cy={60} rx={42} ry={52} rot={rot} color={col} delay={0} />
      </g>
    </svg>
  )
  return (
    <div className="celd" aria-hidden="true">
      {/* sol köşe: balon (doğum günü) ya da yıldız balon (yıl dönümü) */}
      <div className="celd-item celd-left">
        {cake ? (
          balloonSvg("l", b, -10, 0.3)
        ) : (
          <svg viewBox="0 0 100 220" className="celd-svg">
            <defs>{foil}</defs>
            <g className="celo-float" style={{ animationDelay: ".3s" }}>
              <path d="M52 104C42 146 64 172 52 220" className="celo-string" />
              <StarBalloon uid={uid} x={50} y={58} r={44} delay={0} />
            </g>
          </svg>
        )}
      </div>
      {/* sağ köşe: altın rakam balonu (iş yılı) ya da ikinci balon */}
      <div className={cn("celd-item celd-right", number && "celd-number")}>
        {number ? (
          <svg viewBox="0 0 120 230" className="celd-svg">
            <defs>{foil}</defs>
            <g className="celo-float" style={{ animationDelay: "1.2s" }}>
              <path d="M60 128C50 160 72 184 60 230" className="celo-string" />
              <NumberBalloon uid={uid} years={years} x={60} y={64} delay={0} />
            </g>
          </svg>
        ) : (
          balloonSvg("r", cake ? c : "#f6c54a", 10, 1.2)
        )}
      </div>
      {/* konfeti ve ışıltı — kartın alt yarısında */}
      <div className="celd-fx">
        {[
          [8, 62, 7, 3, cake ? b : "#f6c54a", 30, 7.2, 0.2],
          [18, 48, 5, 5, "#ffffff", 0, 8.4, 3.1],
          [30, 70, 8, 3, cake ? c : "#ffe08a", -40, 7.8, 1.4],
          [70, 54, 6, 3, "#f6c54a", 55, 8.8, 5.6],
          [82, 66, 5, 5, cake ? b : "#ffffff", 0, 7.4, 2.6],
          [92, 46, 8, 3, cake ? c : "#f6c54a", -20, 9.2, 0.9],
          [56, 44, 5, 3, "#ffffff", 70, 8.0, 4.4],
        ].map(([x, y, w, h, col, r, d, delay], i) => (
          <i
            key={i}
            className="celd-bit"
            style={{
              left: `${x}%`,
              top: `${y}%`,
              width: w,
              height: h,
              background: col,
              "--r": `${r}deg`,
              animationDuration: `${d}s`,
              animationDelay: `${-delay}s`,
            }}
          />
        ))}
        {[
          [14, 52, 0],
          [86, 58, 1.3],
          [64, 46, 2.2],
        ].map(([x, y, d], i) => (
          <i
            key={`s${i}`}
            className="celd-star"
            style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${d}s` }}
          />
        ))}
      </div>
    </div>
  )
}

/**
 * @param {{size: number, scene: "birthday"|"anniversary"|"both", years?: number|null,
 *   state?: string, expression?: string, bare?: boolean}} p
 */
