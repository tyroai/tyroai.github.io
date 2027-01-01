// Haritada el: sürükleyince kayar, iki parmakla ya da ⌘ + tekerlekle yakınlaşır, çift tıkta oraya yaklaşır, bırakınca biraz daha süzülür.
// Düz tekerlek sayfayı kaydırır; haritaya bir kez dokunulduysa (imleç üstündeyken) o da yakınlaştırır. Klavye: + − 0.
import { useEffect, useRef } from "react"

const SKIP = "button, a, input, .td-film, .td-olay, .ty-seg, .td-yakin"
/** live: bkz. live.js · off: el çekilir (olay yerinde) · onGrab(): kişi haritayı eline aldı · onHome(): ilk görünüm */
export function useHands(ref, live, { off, ...call }) {
  const now = useRef(call); now.current = call
  useEffect(() => {
    const el = ref.current; if (!el || off) return undefined
    const onGrab = () => now.current.onGrab(), onHome = () => now.current.onHome(), L = live.current, on = new AbortController(), opt = { signal: on.signal }, hard = { signal: on.signal, passive: false }, down = new Map(); let grab = null, pinch = null, moved = false, warm = false, over = false, trail = [], twist = 1
    const at = (e) => { const r = el.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] }, mid = () => { const [a, b] = [...down.values()]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.hypot(a[0] - b[0], a[1] - b[1])] }
    const take = (p) => { grab = { p: L.view.ground(...p), from: p }; trail = [] }
    el.addEventListener("pointerdown", (e) => {
      if (e.button || e.target.closest(SKIP) || !L.cam) return
      if (!down.size) moved = false
      warm = true; down.set(e.pointerId, at(e)); if (down.size === 1) take(at(e)); else if (down.size === 2) { const [x, y, d] = mid(); pinch = { p: L.view.ground(x, y), d, k: L.cam.k }; moved = true; onGrab() }
    }, opt)
    el.addEventListener("pointermove", (e) => {
      if (!down.has(e.pointerId)) return
      const p = at(e); down.set(e.pointerId, p)
      if (pinch && down.size > 1) { const [x, y, d] = mid(); return L.hold(L.pin(pinch.p, x, y, L.fence({ ...L.cam, k: (pinch.k * d) / (pinch.d || 1) }).k)) }
      if (!grab || (!moved && Math.hypot(p[0] - grab.from[0], p[1] - grab.from[1]) < 5)) return undefined
      if (!moved) { moved = true; el.setPointerCapture?.(e.pointerId); el.dataset.tutuldu = ""; onGrab() }
      trail.push([e.timeStamp, ...p]); if (trail.length > 6) trail.shift()
      return L.hold(L.pin(grab.p, ...p))
    }, opt)
    const up = (e) => {
      if (!down.delete(e.pointerId)) return
      delete el.dataset.tutuldu
      if (down.size) { pinch = null; take([...down.values()][0]); return }
      const a = trail[0], b = trail.at(-1)
      if (grab && moved && !pinch && b && e.type === "pointerup" && e.timeStamp - b[0] < 60 && b[0] - a[0] > 12) { const vx = (b[1] - a[1]) / (b[0] - a[0]), vy = (b[2] - a[2]) / (b[0] - a[0]); if (Math.hypot(vx, vy) > 0.25) L.chase(L.pin(grab.p, b[1] + vx * 170, b[2] + vy * 170)) }
      grab = pinch = null
    }
    el.addEventListener("pointerup", up, opt); el.addEventListener("pointercancel", up, opt)
    el.addEventListener("click", (e) => { if (moved && !e.target.closest(SKIP)) { e.stopPropagation(); e.preventDefault(); moved = false } }, { signal: on.signal, capture: true })
    el.addEventListener("pointerenter", () => { over = true }, opt); el.addEventListener("pointerleave", () => { over = false; if (!down.size) warm = false }, opt)
    el.addEventListener("dblclick", (e) => { if (e.target.closest(`${SKIP}, .td-gemi, .td-ad, .td-liman`)) return; onGrab(); L.to(L.fence(L.zoom(2, ...at(e))), 380) }, opt)
    el.addEventListener("wheel", (e) => {
      const free = e.ctrlKey || e.metaKey; if (!L.cam || e.target.closest(".td-film") || (!free && !warm)) return
      const d = Math.max(-140, Math.min(140, e.deltaY * (e.deltaMode ? 18 : 1))); if (!d || (!free && d > 0 && L.goal.k <= L.home.k * 1.001)) return
      e.preventDefault(); onGrab(); L.chase(L.zoom(Math.exp(-d * (e.ctrlKey ? 0.011 : 0.0024)), ...at(e)))
    }, hard)
    // Safari'de dokunmatik yüzeyde iki parmak
    el.addEventListener("gesturestart", (e) => { e.preventDefault(); twist = 1; onGrab() }, hard); el.addEventListener("gesturechange", (e) => { e.preventDefault(); L.chase(L.zoom(e.scale / twist, ...at(e))); twist = e.scale }, hard)
    addEventListener("keydown", (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey || !(over || el.contains(document.activeElement)) || /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName) || document.querySelector(".ty-pop, .ty-ask")) return
      if (e.key === "0") onHome(); else if (e.key === "+" || e.key === "=" || e.key === "-") { onGrab(); L.to(L.fence(L.zoom(e.key === "-" ? 1 / 1.7 : 1.7)), 300) } else return
      e.preventDefault()
    }, opt)
    return () => { on.abort(); delete el.dataset.tutuldu }
  }, [off]) // eslint-disable-line
}
