// Elle taşıma: bir nesneyi parmağın ya da imlecin ucunda gezdirir. React'e yazmaz; hayaleti kendisi yürütür, Esc bırakır.
/**
 * carry(e, { ghost: () => öğe, at: [dx, dy], start, move(x, y), drop(x, y), end, tap })
 * 6 px'ten az oynarsa dokunuş sayılır (tap). hold: dokunmatikte nesne kısa basılı tutunca kalkar, kaydırma engellenmez.
 */
export function carry(e, { ghost, at = [0, 0], start, move, drop, end, tap, hold }) {
  if (e.button) return
  const from = [e.clientX, e.clientY], id = e.pointerId, touch = e.pointerType === "touch"
  let el = null, on = false, raf = 0, last = from, ready = !(hold && touch), timer = 0
  const target = e.target, still = (x) => { if (ready && x.cancelable) x.preventDefault() }, menu = (x) => x.preventDefault()
  const paint = () => { raf = 0; if (el) el.style.transform = `translate3d(${last[0] + at[0]}px, ${last[1] + at[1] - (touch ? 34 : 0)}px, 0)`; move?.(last[0], last[1] - (touch ? 34 : 0)) }
  const off = (done) => {
    window.removeEventListener("pointermove", go); window.removeEventListener("pointerup", up); window.removeEventListener("pointercancel", cancel); window.removeEventListener("keydown", key, true); clearTimeout(timer); target.removeEventListener("touchmove", still); window.removeEventListener("contextmenu", menu)
    cancelAnimationFrame(raf); document.documentElement.classList.remove("by-carrying")
    if (el) { const g = el; g.classList.add(done ? "by-landed" : "by-back"); if (!done) g.style.transform = `translate3d(${from[0] + at[0]}px, ${from[1] + at[1]}px, 0)`; setTimeout(() => g.remove(), 220) }
    if (on) end?.()
  }
  const lift = () => {
    on = true; el = ghost?.()
    if (el) { el.classList.add("by-ghost"); (document.querySelector(".ty-app") ?? document.body).append(el) }
    document.documentElement.classList.add("by-carrying"); start?.()
  }
  const go = (x) => {
    if (x.pointerId !== id) return
    last = [x.clientX, x.clientY]
    if (!on) {
      if (Math.hypot(last[0] - from[0], last[1] - from[1]) < 6) return
      if (!ready) { off(false); return } // kaydırıyor, taşımıyor
      lift()
    }
    raf ||= requestAnimationFrame(paint)
  }
  const up = (x) => { if (x.pointerId !== id) return; const was = on, y = x.clientY - (touch ? 34 : 0); const ok = was && drop?.(x.clientX, y) !== false; off(ok); if (!was) tap?.(); else window.addEventListener("click", swallow, { capture: true, once: true }), setTimeout(() => window.removeEventListener("click", swallow, true), 0) }
  const swallow = (x) => { x.stopPropagation(); x.preventDefault() }
  const cancel = () => off(false)
  const key = (k) => { if (k.key === "Escape") { k.preventDefault(); k.stopPropagation(); off(false) } }
  window.addEventListener("pointermove", go); window.addEventListener("pointerup", up); window.addEventListener("pointercancel", cancel); window.addEventListener("keydown", key, true)
  if (touch) { target.addEventListener("touchmove", still, { passive: false }); window.addEventListener("contextmenu", menu) }
  if (!ready) timer = setTimeout(() => { ready = true; lift(); paint(); navigator.vibrate?.(8) }, 240)
}
