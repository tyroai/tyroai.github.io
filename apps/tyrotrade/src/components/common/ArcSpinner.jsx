import { motion } from "motion/react"
import { cn } from "@/lib/utils"

/**
 * Orb inene kadarki çember — `currentColor` çizer, yani hangi yüzeyin
 * üstünde olduğunu ÇAĞIRAN söyler.
 *
 * İki yerde kullanılıyor (veri yenileme bildirimi ve Sabit Giderler'in
 * yükleme hapı). Kopyalansaydı ikisi zamanla iki farklı hızda dönmeye
 * başlardı.
 */
export function ArcSpinner({ className }) {
  return (
    <motion.svg
      viewBox="0 0 24 24"
      className={cn("size-12", className)}
      fill="none"
      aria-hidden="true"
      animate={{ rotate: 360 }}
      transition={{ duration: 0.9, ease: "linear", repeat: Infinity }}
    >
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2.5" opacity="0.18" />
      <circle
        cx="12"
        cy="12"
        r="9"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        // ~30% of the circumference (2π·9 ≈ 56.5) drawn, the rest open.
        strokeDasharray="17 40"
      />
    </motion.svg>
  )
}
