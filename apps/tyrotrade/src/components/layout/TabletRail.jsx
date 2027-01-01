import { useEffect, useRef } from "react"
import { useSidebar } from "@/components/ui/sidebar"
import { useMediaQuery } from "@/hooks/useMediaQuery"

export function TabletRail() {
  const { setOpen } = useSidebar()
  const tablet = useMediaQuery("(min-width: 768px) and (max-width: 1099px)")
  const prev = useRef(null)

  useEffect(() => {
    if (prev.current === tablet) return
    if (prev.current !== null || tablet) setOpen(!tablet)
    prev.current = tablet
  }, [tablet, setOpen])

  return null
}
