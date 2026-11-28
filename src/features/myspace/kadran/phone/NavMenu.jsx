import { useEffect, useRef } from "react"
import { AnimatePresence, motion } from "motion/react"
import { HugeiconsIcon } from "@hugeicons/react"

// Kart tetiğin üstünden yayla açılır, sekmez (kuvvet yok): giriş 260 ms, çıkış kısa.
const SPRING = { type: "spring", bounce: 0, duration: 0.26 }
const OUT = { duration: 0.12, ease: [0.23, 1, 0.32, 1] }

/**
 * Telefon çubuğunun yukarı açılan menüsü (küre: Yeni · Sohbet; en sağdaki simge: sayfalar). Kart
 * tetiğin hizasından doğar (`align`: orta ya da sağ), dışarı dokunmak ya da Esc kapatır ve odak
 * tetiğe döner; oklar seçenekler arasında dolaşır (menü kalıbı). Seçenek: `{ key, label, icon,
 * run, tone }` — `tone: "tyro"` simge kutusunu paletin rengine boyar.
 */
export function NavMenu({ id, open, label, items, align = "center", triggerRef, onClose }) {
  const box = useRef(null)

  useEffect(() => {
    if (!open) return undefined
    box.current?.querySelector('[role="menuitem"]')?.focus({ preventScroll: true })
    const away = (e) => {
      if (box.current?.contains(e.target) || triggerRef.current?.contains(e.target)) return
      onClose(false)
    }
    document.addEventListener("pointerdown", away, true)
    return () => document.removeEventListener("pointerdown", away, true)
  }, [open, onClose, triggerRef])

  const onKeyDown = (e) => {
    if (e.key === "Escape") {
      e.stopPropagation()
      onClose(true)
      return
    }
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return
    const list = [...(box.current?.querySelectorAll('[role="menuitem"]') ?? [])]
    if (!list.length) return
    e.preventDefault()
    const at = list.indexOf(document.activeElement)
    const step = e.key === "ArrowDown" ? 1 : -1
    list[(at + step + list.length) % list.length].focus()
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          ref={box}
          id={id}
          role="menu"
          aria-label={label}
          className="kd-nav-menu"
          data-align={align}
          onKeyDown={onKeyDown}
          initial={{ opacity: 0, scale: 0.96, y: 6 }}
          animate={{ opacity: 1, scale: 1, y: 0, transition: SPRING }}
          exit={{ opacity: 0, scale: 0.97, y: 4, transition: OUT }}
        >
          {items.map((it) => (
            <button
              key={it.key}
              type="button"
              role="menuitem"
              className="kd-nav-mi"
              data-tone={it.tone}
              onClick={() => {
                onClose(false)
                it.run()
              }}
            >
              <span className="kd-nav-mi-ic" aria-hidden="true">
                <HugeiconsIcon icon={it.icon} strokeWidth={1.9} />
              </span>
              {it.label}
            </button>
          ))}
        </motion.div>
      )}
    </AnimatePresence>
  )
}
