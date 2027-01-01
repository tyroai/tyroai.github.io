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

/**
 * KADRAN — Anasayfa'nın üçüncü düzeni (Deneme; `docs/features/anasayfa-kadran.md`). Sahne mantığı
 * Sahneler'in aynısı (`HomeScenes`: TYRO saate göre açar, Geri al, kurallar, düzenleme paneli);
 * farklar: şerit selamlamanın satırında ve "Simgeler" biçiminde, her sahnenin kendi Kadran panosu
 * (sol üstte kadran kartı), bütün kartlar beyaz cam, sohbet kadran kartının içinde.
 */
export function KadranHome({ env }) {
  const mobile = useIsMobile()
  const root = useRef(null)
  useGlassHover(root, !mobile)
  useUiScale(root, !mobile)
  const [view, setView] = useState("kadran")
  // Sade Anasayfa (isteğe bağlı): açılışta bir kez karar verilir, sayfa açıkken saat geçince değişmez.
  const [calm, setCalm] = useState(() => calmNow())
  // Telefonda kadran seçicinin yeri: sahne şeridinin solu (kart oraya portal ile çizer).
  const [pickerSlot, setPickerSlot] = useState(null)
  // Yön (ileri sağdan, geri soldan) ve animasyonu yeniden başlatan çift/tek adı.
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
