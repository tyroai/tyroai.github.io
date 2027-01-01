import { useCallback, useEffect, useState } from "react"

export function useFullscreen() {
  const [full, setFull] = useState(false)

  const exit = useCallback(() => {
    setFull(false)
    if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {})
  }, [])

  const enter = useCallback(() => {
    setFull(true)
    document.documentElement.requestFullscreen?.().catch(() => {})
  }, [])

  useEffect(() => {
    if (!full) return
    const onChange = () => {
      if (!document.fullscreenElement) setFull(false)
    }
    const onKey = (e) => {
      if (e.key !== "Escape" || document.fullscreenElement) return
      if (
        e.target.closest?.(
          "input, textarea, [role=dialog], [role=alertdialog], [role=listbox], [role=menu]",
        )
      )
        return
      setFull(false)
    }
    document.addEventListener("fullscreenchange", onChange)
    window.addEventListener("keydown", onKey)
    return () => {
      document.removeEventListener("fullscreenchange", onChange)
      window.removeEventListener("keydown", onKey)
    }
  }, [full])

  return { full, enter, exit }
}
