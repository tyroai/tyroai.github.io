import { useEffect, useState } from "react"
import { inkReport, SHADE_BELOW } from "@/lib/gradientInk"

function useInkReport() {
  const [report, setReport] = useState(() => inkReport())
  useEffect(() => {
    const root = document.documentElement
    let raf = 0
    const measure = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        const next = inkReport()
        setReport((prev) => (prev.ink === next.ink && prev.worst === next.worst ? prev : next))
      })
    }
    measure()
    const observer = new MutationObserver(measure)
    observer.observe(root, { attributes: true, attributeFilter: ["data-palette", "class"] })
    return () => {
      observer.disconnect()
      cancelAnimationFrame(raf)
    }
  }, [])
  return report
}

export function useGradientInk() {
  return useInkReport().ink
}

export function useHeroInk() {
  const { ink, worst } = useInkReport()
  return { ink, shade: worst != null && worst < SHADE_BELOW ? ink : null }
}
