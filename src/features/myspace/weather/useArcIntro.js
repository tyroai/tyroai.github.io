import { useEffect } from "react"
import { animate, useMotionValue, useTransform } from "motion/react"
import { useIntroOnce } from "@/features/myspace/hooks/useIntroOnce"

const DURATION = 1.7
const ease = (x) => 1 - Math.pow(1 - x, 3)

export function useArcIntro(target) {
  const play = useIntroOnce("weather-arc")
  const progress = useMotionValue(play ? 0 : 1)
  const ready = target != null
  useEffect(() => {
    if (!play || !ready) return undefined
    const run = animate(progress, 1, { duration: DURATION, ease: "linear" })
    return () => run.stop()
  }, [play, ready, progress])
  return useTransform(progress, (k) => (ready ? target * ease(k) : null))
}
