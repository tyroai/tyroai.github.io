import { useEffect, useRef, useState } from "react"
import { cn } from "@/lib/utils"

export function StickyBar({ children, className }) {
  const sentinel = useRef(null)
  const [stuck, setStuck] = useState(false)
  useEffect(() => {
    const el = sentinel.current
    if (!el || typeof IntersectionObserver === "undefined") return undefined
    const observer = new IntersectionObserver(
      ([entry]) => {
        const top = entry.rootBounds?.top ?? 0
        setStuck(!entry.isIntersecting && entry.boundingClientRect.top < top)
      },
      { root: el.closest(".ms-scroll"), threshold: 0 },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  return (
    <>
      <div ref={sentinel} aria-hidden="true" className="-mb-px h-px" />
      <div
        className={cn(
          "sticky top-0 z-20 -mx-4 bg-background px-4 pb-2 pt-5 transition-shadow duration-200 motion-reduce:transition-none sm:-mx-8 sm:px-8 shortest:static",
          stuck && "shadow-sm",
          className,
        )}
      >
        {children}
      </div>
    </>
  )
}
