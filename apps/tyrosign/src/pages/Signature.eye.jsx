// Posta gözü: ortada küre, çevresinde sekiz denetim. Sağlam dilim yerinde durur; bozulan kopar, küre ışığını imzadaki yerine tutar.
import { Orb } from "@tyro/ui"

const P = 150, R = 108, W = 27
const pt = (a, r = R) => [P + Math.cos(a) * r, P + Math.sin(a) * r]
const seg = (k) => { const a = -Math.PI * 0.875 + (k * Math.PI) / 4, d = Math.PI / 8 - 0.155, [x, y] = pt(a - d), [X, Y] = pt(a + d); return { a, d: `M${x.toFixed(2)} ${y.toFixed(2)}A${R} ${R} 0 0 1 ${X.toFixed(2)} ${Y.toFixed(2)}` } }
export const SEGS = Array.from({ length: 8 }, (_, k) => seg(k))
/** checks: healthOf(kimlik) · at: ışık tutulan denetim · onAt(id|null) · onPick(denetim) */
export function Eye({ checks, at, onAt, onPick, look }) {
  const good = checks.every((c) => c.ok)
  return (
    <div className="sgi-eye" onPointerLeave={() => onAt(null)}>
      <svg viewBox="0 0 300 300" role="group" aria-label={`Sağlık: ${checks.filter((c) => c.ok).length} / 8`}>
        <defs>
          <linearGradient id="sgi-ok" x1=".1" y1="0" x2=".9" y2="1"><stop offset="0" className="a" /><stop offset=".5" className="b" /><stop offset="1" className="c" /></linearGradient>
          <linearGradient id="sgi-no" x1=".1" y1="0" x2=".9" y2="1"><stop offset="0" style={{ stopColor: "var(--ty-light-hi)" }} /><stop offset="1" style={{ stopColor: "var(--ty-light)" }} /></linearGradient>
        </defs>
        <circle cx={P} cy={P} r={R} className="sgi-well" strokeWidth={W + 11} />
        {checks.map((c, k) => { const s = SEGS[k]; return (
          <g key={c.id} className="sgi-seg" data-ok={c.ok || undefined} data-on={at === c.id || undefined} tabIndex={0} role="button" aria-label={`${c.label}: ${c.value}`} data-tip={`${c.label}, ${c.value}`} style={{ "--dx": `${(Math.cos(s.a) * 11).toFixed(1)}px`, "--dy": `${(Math.sin(s.a) * 11).toFixed(1)}px`, "--spin": `${k % 2 ? 5 : -6}deg` }}
            onPointerEnter={() => onAt(c.id)} onFocus={() => onAt(c.id)} onBlur={() => onAt(null)} onClick={() => onPick(c)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onPick(c) } }}>
            <path d={s.d} className="shade" strokeWidth={W} /><path d={s.d} className="side" strokeWidth={W} /><path d={s.d} className="face" strokeWidth={W} stroke={`url(#sgi-${c.ok ? "ok" : "no"})`} /><path d={s.d} className="shine" strokeWidth={W - 5} />
          </g>) })}
      </svg>
      <Orb size="38%" className="sgi-pupil" mood={good && !at ? "happy" : "idle"} look={look} />
    </div>
  )
}
