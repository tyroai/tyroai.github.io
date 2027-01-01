import { useEffect } from "react"

const editable = (el) =>
  !!el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))

export function useSlashFocus(ref) {
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented) return
      if (editable(document.activeElement)) return
      if (document.activeElement?.closest?.("[role=dialog]")) return
      if (!ref.current) return
      e.preventDefault()
      ref.current.focus()
    }
    document.addEventListener("keydown", onKey)
    return () => document.removeEventListener("keydown", onKey)
  }, [ref])
}
