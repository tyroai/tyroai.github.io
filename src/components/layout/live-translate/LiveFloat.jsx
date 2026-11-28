import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"

// Açılan yüzeyin hareketi (arayüz temeli): tetiğin yönünden 6 px, %96'dan; giriş 180, çıkış 120 ms.
const EASE = [0.23, 1, 0.32, 1]
const controlButton = () => document.querySelector('[data-tour="control"]')

/**
 * Canlı çevirinin masaüstü penceresi: header'da kendi düğmesi yok, Denetim Merkezi'nin düğmesinin
 * altında (sağa hizalı) açılır — kutucuğa basılınca Denetim kapanır, bu pencere onun yerinde doğar.
 * Dışarı basınca ya da Escape ile kapanır; odak açılışta pencereye, kapanınca Denetim'in düğmesine.
 */
export function LiveFloat({ open, onClose, label, children }) {
  const reduce = useReducedMotion()
  const box = useRef(null)
  const [pos, setPos] = useState(null)

  useLayoutEffect(() => {
    if (!open) return undefined
    const place = () => {
      const r = controlButton()?.getBoundingClientRect()
      setPos(
        r
          ? { top: r.bottom + 8, right: Math.max(8, window.innerWidth - r.right) }
          : { top: 64, right: 16 },
      )
    }
    place()
    window.addEventListener("resize", place)
    return () => window.removeEventListener("resize", place)
  }, [open])

  useEffect(() => {
    if (!open) return undefined
    const el = box.current
    el?.querySelector("button:not([disabled]), select")?.focus({ preventScroll: true })
    const away = (e) => {
      if (!box.current?.contains(e.target)) onClose()
    }
    const esc = (e) => {
      if (e.key !== "Escape") return
      e.stopPropagation()
      onClose()
      controlButton()?.focus({ preventScroll: true })
    }
    document.addEventListener("pointerdown", away, true)
    document.addEventListener("keydown", esc, true)
    return () => {
      document.removeEventListener("pointerdown", away, true)
      document.removeEventListener("keydown", esc, true)
    }
  }, [open, onClose])

  return createPortal(
    <AnimatePresence>
      {open && pos && (
        <motion.div
          ref={box}
          role="dialog"
          aria-label={label}
          className="lt-float"
          style={{ top: pos.top, right: pos.right }}
          initial={reduce ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1, transition: { duration: 0.18, ease: EASE } }}
          exit={{
            opacity: 0,
            y: reduce ? 0 : -4,
            scale: reduce ? 1 : 0.98,
            transition: { duration: 0.12, ease: EASE },
          }}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  )
}
