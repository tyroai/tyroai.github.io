import { useContext, useEffect, useId, useLayoutEffect, useMemo, useRef } from "react"
import { renderMascot } from "@/components/brand/mascot/mascot.mjs"
import { mascotColorsForPalette } from "@/components/brand/mascot/mascotPalette"
import { PaletteContext } from "@/providers/PaletteProvider"

/** Kürenin merkezi kadranın %46,7'sinde (imlecin açısı buradan ölçülür). */
const ORB_Y = 0.467

// Yardım kartının küresiyle aynı kostüm: doğum gününde parti şapkası, iş yılında silindir şapka.
const COSTUME = { birthday: { hat: "party" }, anniversary: { hat: "tophat" } }

/** Gözler bakılan yöne kayar (maskotun tuvalinde ±11 / ±8 birim; geçiş CSS'te). */
function placeLook(node, angle) {
  const look = node?.querySelector("[data-look]")
  if (!look) return
  const r = (angle * Math.PI) / 180
  look.style.transform = `translate(${(11 * Math.sin(r)).toFixed(1)}px, ${(-8 * Math.cos(r)).toFixed(1)}px)`
}

/**
 * TYRO maskotu (uygulamanın `mascot.mjs`i, birebir): durum, ifade, gözlük, kostüm ya da ışıltı
 * değişince SVG bir kez yeniden yazılır; aynı dizgi gelirse DOM'a dokunulmaz (keyframe'ler baştan
 * başlamasın). Bakış `[data-look]` grubunu doğrudan kaydırır — üstüne gelinen işe (`aim`), yoksa
 * imlece (kadranın kartı boyunca, yalnız fare), yoksa sıradaki işe (`rest`); React durumu yok.
 */
export function TyroFace({ face, mood, aim, rest, reduce }) {
  const id = `kd-tyro-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`
  const palette = useContext(PaletteContext)?.palette ?? "fiesta"
  const box = useRef(null)
  const pointer = useRef(null)
  const look = useRef({ aim, rest })
  const { state, expression, glasses, special, glow, speed, motion } = face

  const html = useMemo(
    () =>
      renderMascot({
        id,
        colors: mascotColorsForPalette(palette),
        state,
        expression,
        glasses,
        costume: COSTUME[special] ?? null,
        glow,
        speed,
        motion,
      }),
    [id, palette, state, expression, glasses, special, glow, speed, motion],
  )

  useLayoutEffect(() => {
    if (!box.current) return
    box.current.innerHTML = html
    placeLook(box.current, look.current.aim ?? pointer.current ?? look.current.rest ?? 180)
  }, [html])

  useLayoutEffect(() => {
    look.current = { aim, rest }
    placeLook(box.current, aim ?? pointer.current ?? rest ?? 180)
  }, [aim, rest])

  // İmleci izle: kadranın kartı boyunca (`.kd-root`), yalnız fare; karede en çok bir yazma.
  useEffect(() => {
    const node = box.current
    const dial = node?.parentElement
    const area = node?.closest(".kd-root") ?? dial
    if (!node || !dial || !area || reduce) return
    let frame = 0
    const onMove = (e) => {
      if (e.pointerType !== "mouse") return
      const r = dial.getBoundingClientRect()
      const dx = e.clientX - (r.left + r.width / 2)
      const dy = e.clientY - (r.top + r.height * ORB_Y)
      pointer.current = (Math.atan2(dx, -dy) * 180) / Math.PI
      if (frame) return
      frame = requestAnimationFrame(() => {
        frame = 0
        placeLook(node, look.current.aim ?? pointer.current ?? look.current.rest ?? 180)
      })
    }
    const onLeave = () => {
      pointer.current = null
      placeLook(node, look.current.aim ?? look.current.rest ?? 180)
    }
    area.addEventListener("pointermove", onMove, { passive: true })
    area.addEventListener("pointerleave", onLeave)
    return () => {
      cancelAnimationFrame(frame)
      area.removeEventListener("pointermove", onMove)
      area.removeEventListener("pointerleave", onLeave)
    }
  }, [reduce])

  return (
    <div ref={box} className="in-masc" data-mood={mood} data-state={state} aria-hidden="true" />
  )
}
