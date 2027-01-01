export function revealTop({ box, el, scrollTop, margin = 12 }) {
  const top = el.top - box.top
  const bottom = el.bottom - box.top
  if (top >= margin && bottom <= box.height - margin) return null
  return Math.max(0, Math.round(scrollTop + top - (box.height - el.height) / 2))
}

export function revealInScroller(scroller, el, { behavior = "smooth" } = {}) {
  const next = revealTop({
    box: scroller.getBoundingClientRect(),
    el: el.getBoundingClientRect(),
    scrollTop: scroller.scrollTop,
  })
  if (next === null) return false
  scroller.scrollTo({ top: next, behavior })
  return true
}
