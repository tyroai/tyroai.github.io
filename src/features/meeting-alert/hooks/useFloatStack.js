import { useEffect } from "react"

export function useFloatStack(ref) {
  useEffect(() => {
    const el = ref.current
    if (!el) return undefined
    const root = document.documentElement
    const set = () => {
      const space = window.innerHeight - el.getBoundingClientRect().top + 12
      root.style.setProperty("--float-stack-bottom", `${Math.ceil(space)}px`)
    }
    set()
    const observer = typeof ResizeObserver === "function" ? new ResizeObserver(set) : null
    observer?.observe(el)
    window.addEventListener("resize", set)
    return () => {
      observer?.disconnect()
      window.removeEventListener("resize", set)
      root.style.removeProperty("--float-stack-bottom")
    }
  }, [ref])
}
