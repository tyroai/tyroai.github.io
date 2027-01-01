import { useEffect, useRef } from "react"
import { animate, motion, useMotionValue } from "motion/react"
import { StationArt } from "../radioParts"
import { coverSide, discPose, uprightDelta } from "./discModel"

const TURN_MS = 10_000
const MOVE = { type: "spring", bounce: 0, duration: 1.4 }
const UPRIGHT = { type: "spring", bounce: 0, duration: 1.6 }

export function DiscArt({ station, box, rest, spinning }) {
  const side = coverSide(box.w, box.h)
  const pose = discPose(box.w, box.h, box.layout)
  const spin = useRef(null)
  const upright = useMotionValue(0)
  const was = useRef(spinning)
  useEffect(() => {
    const stopped = was.current && !spinning
    was.current = spinning
    if (!stopped) return undefined
    const anim = spin.current?.getAnimations?.()[0]
    const t = Number(anim?.currentTime) || 0
    const angle = ((t % TURN_MS) / TURN_MS) * 360 + upright.get()
    const controls = animate(upright, upright.get() + uprightDelta(angle), UPRIGHT)
    return () => controls.stop()
  }, [spinning, upright])

  return (
    <motion.div
      aria-hidden="true"
      className="disc-art"
      data-rest={rest || undefined}
      style={{
        width: side,
        height: side,
        marginLeft: -side / 2,
        marginTop: -side / 2,
        "--disc-side": `${side}px`,
      }}
      initial={false}
      animate={pose}
      transition={MOVE}
    >
      <motion.div className="disc-upright" style={{ rotate: upright }}>
        <div ref={spin} className="disc-spin">
          {station && <StationArt station={station} size="lg" className="size-full" />}
        </div>
      </motion.div>
      <span className="disc-sheen" />
      <span className="disc-hub" />
      <span className="disc-rest" />
    </motion.div>
  )
}
