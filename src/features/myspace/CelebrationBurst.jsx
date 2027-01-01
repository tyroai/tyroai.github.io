import { useEffect, useId, useState } from "react"
import { useReducedMotion } from "motion/react"
import { usePalette } from "@/hooks/usePalette"
import { mascotColorsForPalette } from "@/components/brand/mascot/mascotPalette"
import { burstDue, burstPieces, markBurst } from "./lib/burstOnce"
import "./celebrationBurst.css"

const LIFE_MS = 1700
let owner = null

const store = () => {
  try {
    return window.localStorage
  } catch {
    return null
  }
}

/**
 * Kişinin kendi gününde, günün ilk açılışında bir kez konfeti: kürenin arkasından yukarı saçılır,
 * 1,7 sn sonra kalkar. Azaltılmış harekette yok. Konumu ebeveyn verir (`style`).
 */
export function CelebrationBurst({ style }) {
  const reduce = useReducedMotion()
  const { palette } = usePalette()
  const self = useId()
  const [on, setOn] = useState(() => !reduce && burstDue(store(), new Date()))
  useEffect(() => {
    if (!on) return
    // Sayfada iki kutlama yüzeyi (kadran ve yardım kartı) varsa yalnız ilki patlar.
    owner ??= self
    const first = owner === self
    markBurst(store(), new Date())
    const id = setTimeout(() => setOn(false), first ? LIFE_MS : 0)
    return () => clearTimeout(id)
  }, [on, self])
  if (!on) return null
  const [a, b, c] = mascotColorsForPalette(palette)
  const pieces = burstPieces(26, [a, b, c, "#f6c54a", "#ffffff"])
  return (
    <span className="cel-burst" style={style} aria-hidden="true">
      {pieces.map((p, i) => (
        <i
          key={i}
          data-round={p.round || undefined}
          style={{
            "--dx": `${p.dx}px`,
            "--dy": `${p.dy}px`,
            "--r": `${p.r}deg`,
            background: p.color,
            animationDelay: `${p.delay}ms`,
          }}
        />
      ))}
    </span>
  )
}
