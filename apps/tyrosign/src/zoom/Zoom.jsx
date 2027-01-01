// Yakınlık: üç sayfada aynı düğme takımı. Yakınlaşınca altında "Sığdır" belirir; dönüş yolu hiç kaybolmaz.
import { useCallback, useEffect, useRef, useState } from "react"
import FitToScreenIcon from "@hugeicons/core-free-icons/FitToScreenIcon"
import MinusSignIcon from "@hugeicons/core-free-icons/MinusSignIcon"
import PlusSignIcon from "@hugeicons/core-free-icons/PlusSignIcon"
import { Button, clamp, Icon, isCalm } from "@tyro/ui"
import "./zoom.css"

const STEPS = [1, 1.25, 1.5, 2, 2.5, 3, 4]
/** Bir basamak yakın (1) ya da uzak (-1) */
export const stepZoom = (k, d, max = 4) => (d > 0 ? STEPS.find((s) => s > k + 0.02 && s <= max) ?? max : STEPS.findLast((s) => s < k - 0.02) ?? 1)

/** k: sığan hâle göre kat · onStep(±1) · onFit · away: dönecek yer var mı · fit: dönüşün adı */
export function Zoomer({ k, max = 4, onStep, onFit, away = k > 1.02, fit = "Sığdır", className = "" }) {
  const n = Math.round(k * 100)
  return (
    <div className={`sgz ${className}`} role="group" aria-label="Yakınlık" data-away={away || undefined} data-light="yakinlik">
      <div className="sgz-set">
        <Button kind="ghost" icon={PlusSignIcon} tip="Yakınlaş" tipKey="+" disabled={k >= max - 0.01} onClick={() => onStep(1)} />
        <button type="button" className="sgz-n" aria-label={`Yüzde ${n}, ${fit}`} data-tip={away ? fit : undefined} data-tip-k={away ? "0" : undefined} disabled={!away} onClick={onFit}>%{n}</button>
        <Button kind="ghost" icon={MinusSignIcon} tip="Uzaklaş" tipKey="-" disabled={!away} onClick={() => onStep(-1)} />
      </div>
      {away && <button type="button" className="sgz-fit" data-tip="Başa dön" data-tip-k="Esc" onClick={onFit}><Icon of={FitToScreenIcon} size={15} />{fit}</button>}
    </div>
  )
}

/**
 * Düz sahnenin kamerası: `view` çerçeve, `cam` içindeki kat (transform-origin 0 0). `body()` içeriğin, `home()` ilk bakılacak yerin kutusu (ekranda).
 * Tekerlek + ⌘ ya da iki parmak: imlecin altına yakınlaşır. Yakınken tekerlek ve sürükleme gezdirir, boşluğa dokunuş sığdırır.
 */
export function useCamera({ max = 4, body, home, enabled = true }) {
  const view = useRef(null), cam = useRef(null), at = useRef({ k: 1, x: 0, y: 0 }), touch = useRef(new Map()), held = useRef(null), quiet = useRef(false), [k, setK] = useState(1)
  const io = useRef({}); io.current = { body, home }
  const paint = useCallback((next, live) => { const c = cam.current; if (!c) return; at.current = next; c.style.transition = live || isCalm() ? "none" : ""; c.style.transform = next.k === 1 && !next.x && !next.y ? "" : `translate(${next.x}px, ${next.y}px) scale(${next.k})`; setK(next.k) }, [])
  /** Ekrandaki kutu → katın kendi ölçüsünde, geçiş sürerken de doğru */
  const local = useCallback((r) => { const v = cam.current.getBoundingClientRect(), s = v.width / cam.current.offsetWidth || 1; return { x: (r.left - v.left) / s, y: (r.top - v.top) / s, w: r.width / s, h: r.height / s } }, [])
  const hold = useCallback((n) => { const b = io.current.body?.(), v = view.current; if (!b || n.k <= 1.001) return { k: 1, x: 0, y: 0 }; const q = local(b), W = v.clientWidth / 2, H = v.clientHeight / 2; return { k: n.k, x: clamp(n.x, W - (q.x + q.w) * n.k, W - q.x * n.k), y: clamp(n.y, H - (q.y + q.h) * n.k, H - q.y * n.k) } }, [local])
  const fit = useCallback(() => paint({ k: 1, x: 0, y: 0 }), [paint])
  /** Çerçevedeki (sx, sy) noktası yerinde kalarak k katına */
  const to = useCallback((n, sx, sy, live) => { const a = at.current, z = clamp(n, 1, max); paint(hold({ k: z, x: sx - ((sx - a.x) * z) / a.k, y: sy - ((sy - a.y) * z) / a.k }), live) }, [hold, max, paint])
  /** Kutuyu çerçevenin (fx, fy) oranındaki yerine getir */
  const look = useCallback((r, z, fx = 0.5, fy = 0.5) => { const v = view.current; if (!r || !v) return; const q = local(r); paint(hold({ k: clamp(z, 1, max), x: v.clientWidth * fx - (q.x + q.w / 2) * z, y: v.clientHeight * fy - (q.y + q.h / 2) * z })) }, [hold, local, max, paint])
  const step = useCallback((d) => { const a = at.current, z = stepZoom(a.k, d, max), v = view.current; if (!v) return; if (z <= 1) return fit(); const h = a.k === 1 && io.current.home?.(); return h ? look(h, z) : to(z, v.clientWidth / 2, v.clientHeight / 2) }, [fit, look, max, to])
  useEffect(() => {
    const v = view.current; if (!v || !enabled) return undefined
    const pos = (e) => { const r = v.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] }, span = () => { const [a, b] = [...touch.current.values()]; return { d: Math.hypot(a[0] - b[0], a[1] - b[1]), x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 } }
    const wheel = (e) => { const a = at.current; if (e.ctrlKey || e.metaKey) { e.preventDefault(); to(a.k * Math.exp(-e.deltaY * (e.ctrlKey && Math.abs(e.deltaY) < 40 ? 0.012 : 0.0032)), ...pos(e), true) } else if (a.k > 1) { e.preventDefault(); paint(hold({ k: a.k, x: a.x - e.deltaX, y: a.y - e.deltaY }), true) } }
    const down = (e) => { if (e.button || (!touch.current.size && e.target.closest("[role=slider], .sgz, input, textarea"))) return; if (touch.current.size) e.stopPropagation(); quiet.current = false; touch.current.set(e.pointerId, pos(e)); if (touch.current.size === 2) { held.current = null; quiet.current = true; touch.current.base = { ...span(), k: at.current.k } } else if (at.current.k > 1) held.current = { p: pos(e), x: at.current.x, y: at.current.y, on: false } }
    const move = (e) => {
      if (!touch.current.has(e.pointerId)) return; touch.current.set(e.pointerId, pos(e))
      if (touch.current.size === 2) { const s = span(), b = touch.current.base; if (!b) return; const z = clamp((b.k * s.d) / (b.d || 1), 1, max); to(z, s.x, s.y, true); return }
      const h = held.current; if (!h) return; const q = pos(e), dx = q[0] - h.p[0], dy = q[1] - h.p[1]
      if (!h.on) { if (Math.hypot(dx, dy) < 5) return; h.on = quiet.current = true; v.setPointerCapture?.(e.pointerId); v.dataset.held = "" }
      paint(hold({ k: at.current.k, x: h.x + dx, y: h.y + dy }), true)
    }
    const up = (e) => { touch.current.delete(e.pointerId); if (touch.current.size < 2) touch.current.base = null; held.current = null; delete v.dataset.held }
    // Gezdirdikten sonra gelen tıklama bir seçim değildir
    const click = (e) => { if (quiet.current) { quiet.current = false; e.stopPropagation(); e.preventDefault() } }
    v.addEventListener("wheel", wheel, { passive: false }); v.addEventListener("pointerdown", down, true); v.addEventListener("pointermove", move); v.addEventListener("pointerup", up); v.addEventListener("pointercancel", up); v.addEventListener("click", click, true)
    return () => { v.removeEventListener("wheel", wheel); v.removeEventListener("pointerdown", down, true); v.removeEventListener("pointermove", move); v.removeEventListener("pointerup", up); v.removeEventListener("pointercancel", up); v.removeEventListener("click", click, true) }
  }, [enabled, hold, max, paint, to])
  return { view, cam, k, fit, step, look, to, max }
}

/** Sayfanın Esc sırası, merceğinkinden önce: f true dönerse tuş burada biter. Yazı kutusu ve açık liste kendi işini görür */
export function useEscape(f) {
  const ref = useRef(f); ref.current = f
  useEffect(() => { const k = (e) => { if (e.key !== "Escape" || e.target.closest?.("input:not([type=range]), textarea") || document.querySelector(".ty-pop, .ty-ask, .ty-lit, .tys-pop")) return; if (ref.current()) { e.preventDefault(); e.stopPropagation() } }; window.addEventListener("keydown", k, true); return () => window.removeEventListener("keydown", k, true) }, [])
}
