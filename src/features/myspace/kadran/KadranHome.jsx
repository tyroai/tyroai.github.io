import "@/lib/i18n/kadran"
import "@/styles/kadran-glass.css"
import { useMemo, useRef, useState } from "react"
import { useIsMobile } from "@/hooks/use-mobile"
import { calmNow, revealCalm } from "@/lib/calmHome"
import { HomeScenes } from "../scenes/HomeScenes"
import { KadranGreeting } from "./KadranGreeting"
import { KadranPhoneContext, PHONE_VIEWS } from "./phone/phoneView"
import { useGlassHover } from "./useGlassHover"
import { useUiScale } from "./useUiScale"
import "./kadran.css"
import "./phone/phone.css"

export function KadranHome({ env }) {
  const mobile = useIsMobile()
  const root = useRef(null)
  useGlassHover(root, !mobile)
  useUiScale(root, !mobile)
  const [view, setView] = useState("kadran")
  const [calm, setCalm] = useState(() => calmNow())
  const [pickerSlot, setPickerSlot] = useState(null)
  const [turn, setTurn] = useState({ dir: 1, flip: false })
  const phone = useMemo(
    () =>
      mobile
        ? {
            view,
            pickerSlot,
            setView: (next) => {
              if (next === view) return
              const dir = PHONE_VIEWS.indexOf(next) > PHONE_VIEWS.indexOf(view) ? 1 : -1
              setTurn((t) => ({ dir, flip: !t.flip }))
              setView(next)
              document.querySelector("[data-myspace-scroll]")?.scrollTo({ top: 0 })
            },
          }
        : null,
    [mobile, view, pickerSlot],
  )
  return (
    <KadranPhoneContext.Provider value={phone}>
      <div
        ref={root}
        className="kd-root kd-home"
        data-phone={mobile ? "" : undefined}
        data-calm={calm ? "" : undefined}
        data-view={mobile ? view : undefined}
        data-anim={mobile ? (turn.flip ? "a" : "b") : undefined}
        style={mobile ? { "--kd-dir": turn.dir } : undefined}
      >
        <HomeScenes
          env={env}
          kadran
          calm={
            calm
              ? {
                  onReveal: () => {
                    revealCalm()
                    setCalm(false)
                  },
                }
              : null
          }
          lead={
            <>
              <KadranGreeting env={env} />
              {mobile && <span ref={setPickerSlot} className="kd-dp-slot" />}
            </>
          }
        />
      </div>
    </KadranPhoneContext.Provider>
  )
}

export default KadranHome
