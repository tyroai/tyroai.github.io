const RING_MS = 1700

export function revealCard(id) {
  setTimeout(() => {
    const el = document.querySelector(`[data-widget-slot="${CSS.escape(id)}"]`)
    if (!el) return
    el.setAttribute("data-just-added", "")
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    el.scrollIntoView({ block: "nearest", behavior: calm ? "auto" : "smooth" })
    setTimeout(() => el.removeAttribute("data-just-added"), RING_MS)
  }, 80)
}
