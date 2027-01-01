export function withTouchOpenFocus(onOpenAutoFocus) {
  return (event) => {
    onOpenAutoFocus?.(event)
    if (event.defaultPrevented) return
    if (typeof window === "undefined" || !window.matchMedia("(pointer: coarse)").matches) return
    event.preventDefault()
    event.currentTarget?.focus?.({ preventScroll: true })
  }
}
