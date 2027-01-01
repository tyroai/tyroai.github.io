import { useCallback, useRef } from "react"
import { HugeiconsIcon } from "@hugeicons/react"

export function useAnimatedIcon(item) {
  const iconRef = useRef(null)
  const AnimatedIcon = item.animatedIcon

  const onMouseEnter = useCallback(() => {
    iconRef.current?.startAnimation?.()
  }, [])
  const onMouseLeave = useCallback(() => {
    iconRef.current?.stopAnimation?.()
  }, [])

  const icon = AnimatedIcon ? (
    <AnimatedIcon ref={iconRef} className="shrink-0" aria-hidden="true" />
  ) : item.icon ? (
    <HugeiconsIcon icon={item.icon} />
  ) : null

  return {
    icon,
    hoverProps: AnimatedIcon ? { onMouseEnter, onMouseLeave } : {},
  }
}
