// Dokunmatik: parmak gezdirir, basılı tutmak ipliği kaldırır.
import { useRef } from "react"

/** Titreşim: tarayıcı, sayfaya henüz dokunulmadıysa izin vermez */
export const tap = (ms) => { if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.(ms) }

export function useTouch({ eng, hold, lift, place }) {
  const id = useRef(0)
  return {
    arm: (d) => { clearTimeout(id.current); id.current = setTimeout(() => { if (!hold.current && lift(d.seg, d.x, d.y, d.hit.w, false)) { tap(12); d.moved = true; place(d.x + 14, d.y - 64); eng.current.run() } }, 300) },
    disarm: () => clearTimeout(id.current),
  }
}
