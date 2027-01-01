import { motion, useReducedMotion } from "motion/react"
import { HugeiconsIcon } from "@hugeicons/react"
import ArrowLeft01Icon from "@hugeicons/core-free-icons/ArrowLeft01Icon"

const SPRING = { type: "spring", duration: 0.32, bounce: 0.12 }
// Tek renk (degrade yok): paletin yazı tonu — selamdaki adın rengi, açık ve koyu temada AA.
const INK = "var(--brand-text)"
// Üstüne gelince: beyaz cam kapsül, kenarı ince palet çizgisi (renk yalnız kenarda).
const GLASS = `linear-gradient(var(--card), var(--card)) padding-box, linear-gradient(${INK}, ${INK}) border-box`

/**
 * Çentiğin aç/kapa tutamağının görünen yüzü (düğme `EdgeNotch`te). Sakin ve seçilir: dururken
 * paletin tek renginde ince, yarı saydam çizgi (4 × 30); üstüne gelince ya da klavyeyle odakta küçük
 * beyaz cam kapsüle (18 × 40) büyür — kenarı ince palet çizgisi, içinde koyu küçük ok yönü gösterir.
 * Hareket `motion`la (yay, 320 ms): ilk CSS'e kural eklemez. Azaltılmış harekette yalnız solar.
 */
export function NotchHandle({ open, active }) {
  const reduce = useReducedMotion()
  const t = reduce ? { duration: 0.12 } : SPRING
  return (
    <motion.span
      aria-hidden="true"
      className="relative grid place-items-center overflow-hidden rounded-full"
      initial={false}
      animate={{ width: active ? 18 : 4, height: active ? 40 : 30, opacity: active ? 1 : 0.75 }}
      transition={t}
      style={{
        border: active ? "1.5px solid transparent" : "0",
        background: active ? GLASS : INK,
        boxShadow: active
          ? "0 4px 12px -4px rgb(20 25 31 / 0.22), 0 1px 2px rgb(20 25 31 / 0.08)"
          : "none",
      }}
    >
      <motion.span
        className="grid place-items-center"
        initial={false}
        animate={{ opacity: active ? 1 : 0, x: active || reduce ? 0 : open ? -3 : 3 }}
        transition={t}
        style={{ color: "var(--notch-ink)" }}
      >
        <HugeiconsIcon
          icon={ArrowLeft01Icon}
          size={13}
          strokeWidth={2.2}
          style={{ transform: open ? "rotate(180deg)" : undefined }}
        />
      </motion.span>
    </motion.span>
  )
}
