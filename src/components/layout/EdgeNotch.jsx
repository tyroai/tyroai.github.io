import { useEffect, useState } from "react"
import { motion } from "motion/react"
import { useWhatsNewCardStyle } from "@/hooks/useWhatsNewCardStyle"
import { useEdgeNotchDesign } from "@/hooks/useEdgeNotchDesign"
import { useLocale } from "@/hooks/useLocale"
import { useEdgeNotchOpen } from "@/hooks/useEdgeNotchOpen"
import { useKadranHome } from "@/hooks/useKadranHome"
import { NOTCH_COLLAPSED_X, NOTCH_ENTER_X, NOTCH_SHELL_CLASS } from "@/lib/edgeNotchGeometry"
import { readEdgeNotchOpen, writeEdgeNotchOpen } from "@/lib/edgeNotchState"
import { onPanelRequest } from "@/lib/panelBus"
import { cn } from "@/lib/utils"
import { NotchHandle } from "./notch/NotchHandle"
import { useHandleActive } from "./notch/useHandleActive"
import { NotchShell } from "./notch/NotchShell"
import { NotchSlots } from "./notch/NotchSlots"
import { useNotchCounts } from "./useNotchCounts"


const NOTCH_EXPAND_MS = 450
const DELAYS = [0.35, 0.45, 0.55]

export function EdgeNotch({ scope = "pages" }) {
  const { t } = useLocale()
  const open = useEdgeNotchOpen(scope)
  const [panel, setPanel] = useState(null)
  useEffect(() => {
    let timer
    const claim = (name) => () => {
      if (!window.matchMedia("(min-width: 1024px)").matches) return false
      clearTimeout(timer)
      if (readEdgeNotchOpen(scope)) {
        setPanel(name)
      } else {
        writeEdgeNotchOpen(true, scope)
        timer = setTimeout(() => setPanel(name), NOTCH_EXPAND_MS)
      }
      return true
    }
    const offMail = onPanelRequest("mail", claim("mail"))
    const offCalendar = onPanelRequest("calendar", claim("calendar"))
    return () => {
      clearTimeout(timer)
      offMail()
      offCalendar()
    }
  }, [scope])
  const cardStyle = useWhatsNewCardStyle()
  const cardVariant = cardStyle === "speakinglight" ? "light" : "gravity"
  const chosen = useEdgeNotchDesign()
  const design = useKadranHome() ? "kadran" : chosen

  const counts = useNotchCounts()
  const [handleActive, handleEvents] = useHandleActive()

  return (
    <motion.nav
      data-slot="edge-notch"
      data-open={open ? "" : undefined}
      aria-label={t("notch.aria")}
      initial={{ x: NOTCH_ENTER_X, opacity: 0 }}
      animate={{ x: open ? "0%" : NOTCH_COLLAPSED_X, opacity: 1 }}
      transition={{ type: "spring", stiffness: 260, damping: 28, mass: 0.9 }}
      className="pointer-events-auto relative w-full"
    >
      <NotchShell
        design={design}
        cardVariant={cardVariant}
        className={cn(NOTCH_SHELL_CLASS, "w-full")}
      >
        {
}
        <button
          type="button"
          onClick={() => writeEdgeNotchOpen(!open, scope)}
          aria-label={open ? t("notch.collapse") : t("notch.expand")}
          aria-expanded={open}
          title={open ? t("notch.collapse") : t("notch.expand")}
          {...handleEvents}
          className="group/handle absolute -left-[0.9375rem] top-1/2 z-10 flex h-16 w-6 pointer-coarse:after:absolute pointer-coarse:after:-inset-x-2.5 pointer-coarse:after:inset-y-0 -translate-y-1/2 items-center justify-end rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-[var(--notch-focus)]"
        >
          <NotchHandle open={open} active={handleActive} />
        </button>
        <NotchSlots
          side="left"
          mobile={false}
          panel={panel}
          onPanel={setPanel}
          counts={counts}
          delays={DELAYS}
        />
      </NotchShell>
    </motion.nav>
  )
}
