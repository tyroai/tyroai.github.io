import { motion, useReducedMotion } from "motion/react"
import "./paperClip.css"

// Arkadaki sayfalar: her biri bir tık dar, alttan biraz görünür ve soluk (ataşın tuttuğu deste).
const PAGES = [
  { y: 7, scale: 0.955, opacity: 0.9, delay: 0.06 },
  { y: 13, scale: 0.91, opacity: 0.65, delay: 0.1 },
]

/**
 * Yardım kartındaki beyaz kağıdın arkasındaki sayfalar (ürün sahibi: "arkada başka sayfa olduğunu
 * hissettir"): kart birden çok öneriyi sırayla gösteriyor — deste bunu söyler. Kağıdın kardeşi,
 * ondan önce çizilir (arkada kalır); kapsayıcısı kağıtla aynı boyda ve `position: relative`.
 */
export function PaperPages({ delay = null, exit = null }) {
  const reduce = useReducedMotion()
  return PAGES.map((g, i) => (
    <motion.span
      key={i}
      aria-hidden="true"
      className="orb-page"
      initial={reduce ? false : { opacity: 0, y: 0, scale: 0.96 }}
      animate={{ opacity: g.opacity, y: g.y, scale: g.scale }}
      exit={exit ?? undefined}
      transition={
        reduce
          ? { duration: 0 }
          : { type: "spring", duration: 0.34, bounce: 0.1, delay: delay ?? g.delay }
      }
    />
  ))
}
