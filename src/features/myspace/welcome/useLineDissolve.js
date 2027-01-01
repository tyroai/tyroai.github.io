import { useReducedMotion, useTransform } from "motion/react"

const STEP = 0.1
const SPAN = 0.32
const TOP = 0.97
const BLUR = 10
const LIFT = -12

const toFilter = (b) => (b < 0.25 ? "none" : `blur(${b.toFixed(1)}px)`)

export function useLineDissolve(progress, index) {
  const reduce = useReducedMotion()
  const crisp = TOP - index * STEP
  const gone = crisp - SPAN
  const opacity = useTransform(progress, [gone, crisp], [0, 1])
  const y = useTransform(progress, [gone, crisp], [LIFT, 0])
  const blur = useTransform(progress, [gone + SPAN * 0.15, crisp], [BLUR, 0])
  const filter = useTransform(blur, toFilter)
  return reduce ? undefined : { opacity, y, filter }
}
