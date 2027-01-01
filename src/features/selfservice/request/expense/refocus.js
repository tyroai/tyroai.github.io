export function focusLost() {
  const el = document.activeElement
  return !el || el === document.body || el.getAttribute("role") === "dialog"
}

export function refocus(find, leaving = null) {
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      if (!focusLost() && !(leaving && document.activeElement === leaving)) return
      const el = find()
      el?.focus({ preventScroll: true })
      el?.scrollIntoView({ block: "nearest" })
    }),
  )
}
