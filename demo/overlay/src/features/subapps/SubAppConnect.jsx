import { lazy, Suspense, useEffect, useState } from "react"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import { LOGIN_PALETTE } from "@/providers/PaletteProvider"
import { SUB_APP_EVENT } from "./subApps"

const MascotOrb = lazy(() => import("@/components/brand/mascot/MascotOrb"))

// Geçişin süresi: küre ve yazı oturur, sonra sayfa değişir (girişteki "bağlanılıyor" gibi).
const HOLD_MS = 1500

/**
 * Demo: AI çözümüne geçiş ekranı. Kart `SUB_APP_EVENT` yayar; ekran yumuşakça kapanır, ortada
 * maskot "bağlanıyor" hâlinde, altında "tyro Forecast'a bağlanılıyor". Süre dolunca `go()`.
 */
export function SubAppConnect() {
  const [app, setApp] = useState(null)
  const reduce = useReducedMotion()
  useEffect(() => {
    const on = (e) => setApp(e.detail)
    window.addEventListener(SUB_APP_EVENT, on)
    return () => window.removeEventListener(SUB_APP_EVENT, on)
  }, [])
  useEffect(() => {
    if (!app) return undefined
    const t = setTimeout(() => {
      app.go()
      // İç yol (RM) sayfayı değiştirmez: ekran kapanır.
      if (app.internal) setTimeout(() => setApp(null), 250)
    }, reduce ? 300 : HOLD_MS)
    return () => clearTimeout(t)
  }, [app, reduce])

  return (
    <AnimatePresence>
      {app && (
        <motion.div
          key="subapp-connect"
          role="status"
          aria-live="polite"
          className="fixed inset-0 z-[200] flex flex-col items-center justify-center gap-6 bg-background/80 backdrop-blur-xl"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        >
          <motion.div
            initial={{ scale: 0.82, opacity: 0, y: 12 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            transition={{ type: "spring", stiffness: 220, damping: 22, delay: 0.05 }}
            style={{ width: 168, height: 180 }}
            aria-hidden="true"
          >
            <Suspense fallback={null}>
              <MascotOrb decorative state="logging-in" paletteId={LOGIN_PALETTE} size={130} />
            </Suspense>
          </motion.div>
          <motion.div
            className="flex flex-col items-center gap-2 text-center"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.18 }}
          >
            <p lang="en" className="text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">Connecting to</p>
            <p className="text-2xl font-semibold tracking-tight text-foreground">{app.title}</p>
            <div className="mt-3 h-1 w-40 overflow-hidden rounded-full bg-foreground/10">
              <motion.div
                className="h-full rounded-full bg-brand"
                initial={{ width: "0%" }}
                animate={{ width: "100%" }}
                transition={{ duration: (reduce ? 300 : HOLD_MS) / 1000, ease: "easeInOut" }}
              />
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
