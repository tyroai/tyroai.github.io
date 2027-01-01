
const FIELD = "input, .req-ctl, [data-ms-trigger], [role='radio'][tabindex='0']"
const OPEN_KEYS = new Set(["Enter", " ", "ArrowDown", "ArrowUp"])

export function enterNext(e) {
  if (e.key !== "Enter" || e.shiftKey || e.altKey || e.ctrlKey || e.metaKey) return
  if (e.nativeEvent?.isComposing) return
  e.preventDefault()
  const field = e.currentTarget
  const cells = [...(field.closest("[data-xl-card]")?.querySelectorAll("[data-xl-cell]") ?? [])]
  const at = cells.findIndex((c) => c.contains(field))
  const next = cells
    .slice(at + 1)
    .map((c) => c.querySelector(FIELD))
    .find(Boolean)
  if (next) next.focus()
  else field.blur()
}

function scrollParent(el) {
  for (let p = el.parentElement; p; p = p.parentElement) {
    const { overflowY } = getComputedStyle(p)
    if ((overflowY === "auto" || overflowY === "scroll") && p.scrollHeight > p.clientHeight)
      return p
  }
  return null
}

export function revealList() {
  const reveal = (el) => {
    const panel = el.querySelector("[data-morph-open] [data-ms-shape]")
    const scroller = panel && scrollParent(el)
    if (!scroller) return
    const box = el.getBoundingClientRect()
    const view = scroller.getBoundingClientRect()
    const hidden = panel.getBoundingClientRect().bottom - view.bottom + 12
    const top = Math.min(hidden, box.top - view.top - 8)
    if (top <= 0) return
    const calm = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    scroller.scrollBy({ top, behavior: calm ? "auto" : "smooth" })
  }
  const later = (el) => window.setTimeout(() => reveal(el), 260)
  return {
    onClickCapture: (e) => later(e.currentTarget),
    onKeyDownCapture: (e) => OPEN_KEYS.has(e.key) && later(e.currentTarget),
  }
}
