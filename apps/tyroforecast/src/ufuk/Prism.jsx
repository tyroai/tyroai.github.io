import { useEffect, useRef, useState } from "react"
import { clamp, isCalm } from "@tyro/ui"

/** Tayfın saati: açılınca 0 → 1, kapanınca geri. Yarıda dönebilir; sakin harekette doğrudan sona gider */
export function usePrismClock(on, up = 1500, down = 800) {
  const t = useRef(0), [, force] = useState(0)
  useEffect(() => {
    if (isCalm()) { t.current = on ? 1 : 0; force((n) => n + 1); return undefined }
    if (t.current === (on ? 1 : 0)) return undefined
    let id, last = performance.now()
    const f = (now) => { const dt = Math.min(48, now - last); last = now; t.current = clamp(t.current + (on ? dt / up : -dt / down), 0, 1); force((n) => n + 1); if (t.current !== (on ? 1 : 0)) id = requestAnimationFrame(f) }
    id = requestAnimationFrame(f)
    return () => cancelAnimationFrame(id)
  }, [on, up, down])
  return t.current
}

/**
 * Cam: kürenin önünde duran üçgen prizma. Sağa itilince ışık toplanır (bantlar üst üste gelip tam tahmini verir), küreye çekilince ayrılır.
 * Dokununca bir nefes: kapanır ya da açılır. Esc ve çift dokunuş camı kaldırır.
 */
export function Prism({ glass, show, open, onOpen, onClose }) {
  const drag = useRef(null), [grip, hold] = useState(false), span = glass.far - glass.near || 1
  const end = () => { const d = drag.current; drag.current = null; hold(false); if (!d) return; if (!d.moved) onOpen(open > 0.5 ? 0 : 1); else if (open > 0.86) onOpen(1); else if (open < 0.1) onOpen(0) }
  return (
    <button type="button" className="uf-glass" role="slider" aria-label="Tayf açıklığı" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(open * 100)} data-light="tayf" data-tip={show > 0.9 && !grip ? (open > 0.5 ? "Sağa it, ışık toplansın" : "Küreye çek, ışık ayrılsın") : undefined}
      style={{ left: glass.x, top: glass.y, width: glass.size, height: glass.size, opacity: show, "--turn": `${(1 - open) * 9 - (1 - show) * 34}deg`, "--rise": `${(1 - show) * -46}px` }}
      onPointerDown={(e) => { e.preventDefault(); e.currentTarget.focus({ preventScroll: true }); drag.current = { x: e.clientX, open, moved: false }; hold(true); e.currentTarget.setPointerCapture(e.pointerId) }}
      onPointerMove={(e) => { const d = drag.current; if (!d) return; const dx = e.clientX - d.x; if (Math.abs(dx) > 3) d.moved = true; if (d.moved) onOpen(clamp(d.open - dx / span, 0, 1)) }}
      onPointerUp={end} onPointerCancel={end} onDoubleClick={onClose}
      onKeyDown={(e) => { const d = { ArrowLeft: 0.1, ArrowDown: -0.1, ArrowRight: -0.1, ArrowUp: 0.1 }[e.key]; if (d) { e.preventDefault(); onOpen(clamp(open + d, 0, 1)) } else if (e.key === "Home") { e.preventDefault(); onOpen(0) } else if (e.key === "End") { e.preventDefault(); onOpen(1) } else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onOpen(open > 0.5 ? 0 : 1) } else if (e.key === "Escape") { e.stopPropagation(); onClose() } }}>
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <defs>
          <linearGradient id="ufg-a" x1=".1" y1="0" x2=".9" y2="1"><stop offset="0" stopColor="var(--gl-1)" /><stop offset=".45" stopColor="var(--gl-2)" /><stop offset="1" stopColor="var(--gl-3)" /></linearGradient>
          <linearGradient id="ufg-b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="var(--gl-1)" /><stop offset=".5" stopColor="var(--gl-4)" /><stop offset="1" stopColor="var(--gl-2)" /></linearGradient>
          <linearGradient id="ufg-e" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff" /><stop offset=".5" stopColor="var(--gl-e)" /><stop offset="1" stopColor="#fff" stopOpacity=".85" /></linearGradient>
          <linearGradient id="ufg-s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".95" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
          <linearGradient id="ufg-r"><stop offset="0" style={{ stopColor: "var(--ty-c4)" }} stopOpacity="0" /><stop offset=".2" style={{ stopColor: "var(--ty-c4)" }} /><stop offset=".4" style={{ stopColor: "var(--ty-c1)" }} /><stop offset=".58" style={{ stopColor: "var(--ty-c5)" }} /><stop offset=".76" style={{ stopColor: "var(--ty-c2)" }} /><stop offset=".92" style={{ stopColor: "var(--ty-c3)" }} /><stop offset="1" style={{ stopColor: "var(--ty-c3)" }} stopOpacity="0" /></linearGradient>
          <radialGradient id="ufg-n"><stop offset="0" stopColor="var(--gl-d)" /><stop offset=".55" stopColor="var(--gl-d)" stopOpacity=".45" /><stop offset="1" stopColor="var(--gl-d)" stopOpacity="0" /></radialGradient>
        </defs>
        <ellipse className="uf-glass-shade" cx="68" cy="108" rx="62" ry="11" fill="url(#ufg-n)" />
        <g className="uf-glass-caustic" fill="url(#ufg-r)"><ellipse cx="80" cy="106" rx="40" ry="6.5" opacity=".16" /><ellipse cx="80" cy="106" rx="39" ry="4.4" opacity=".24" /><ellipse cx="80" cy="105.500" rx="38" ry="2.4" opacity=".4" /></g>
        <g strokeLinejoin="round">
          <path d="M55 12 70 4 114 90 99 100Z" fill="url(#ufg-b)" stroke="var(--gl-e)" strokeWidth=".9" />
          <path d="M70 4 27 90 114 90" fill="none" stroke="var(--gl-e)" strokeWidth=".7" strokeOpacity=".5" />
          <path d="M27 90 11 100" stroke="var(--gl-e)" strokeWidth=".7" strokeOpacity=".5" />
          <path d="M55 12 99 100 11 100Z" fill="url(#ufg-a)" stroke="url(#ufg-e)" strokeWidth="2.4" />
          <path className="uf-glass-rim" d="M55 12 99 100 11 100Z" fill="none" stroke="var(--gl-e)" strokeWidth=".9" />
          <path d="M53.500 20 18 91" stroke="url(#ufg-s)" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M55 34 40 64 58 58Z" fill="#fff" opacity="var(--gl-s)" />
          <path d="M20 96.500H90" stroke="#fff" strokeOpacity=".7" strokeWidth="1.4" strokeLinecap="round" />
        </g>
      </svg>
    </button>
  )
}

/** Işınların ucu: her ışık vurduğu yerde adını ve payını söyler; dokununca tek başına kalır */
export function RayEnds({ lanes, k, totals, format, show, focus, onFocus, width, tones, space }) {
  const at = [], n = lanes[0].v.length - 1
  lanes.forEach((l, i) => { const y = l.key === "duzey" ? l.y - (l.up * k) / 2 : l.y - (l.v[n] * k) / 2; at.push(i ? Math.min(y, at[i - 1] - space) : y) })
  // Yukarı taşan dizi aşağı itilir: adlar birbirine değmez, kenara da yapışmaz
  for (let i = at.length - 1, min = space / 2; i >= 0 && at[i] < min; i--) { at[i] = min; min += space }
  return lanes.map((l, i) => (
    <button key={l.key} type="button" className="uf-ray" aria-pressed={focus === l.key} data-quiet={(focus && focus !== l.key) || undefined} style={{ top: at[i], width, opacity: show * (focus && focus !== l.key ? 0.45 : 1), "--tone": tones[l.key], transitionDelay: `${i * 40}ms` }} onClick={() => onFocus(focus === l.key ? null : l.key)}>
      <span>{l.label}</span><b>{l.key !== "duzey" && totals[l.key] > 0 ? "+" : ""}{format(totals[l.key])}</b>
    </button>
  ))
}
