import { useEffect, useLayoutEffect, useRef, useState } from "react"
import type { RefObject } from "react"

export interface OrbBox {
  w: number
  h: number
  sig: string
  textBottom: number
  rem: number
}

export function useOrbBox(
  hostRef: RefObject<HTMLElement | null>,
  titleRef: RefObject<HTMLElement | null>,
  sig: string,
): OrbBox | null {
  const [box, setBox] = useState<OrbBox | null>(null)
  const sigRef = useRef(sig)
  useLayoutEffect(() => {
    sigRef.current = sig
  }, [sig])

  useEffect(() => {
    const el = hostRef.current
    if (!el || typeof ResizeObserver === "undefined") return undefined
    const measure = () => {
      const title = titleRef.current
      const textBottom = title ? title.offsetTop + title.offsetHeight : 0
      const at = sigRef.current
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16
      setBox((prev) => ({
        w: el.offsetWidth,
        h: el.offsetHeight,
        sig: at,
        rem,
        textBottom: prev?.sig === at ? Math.max(prev.textBottom, textBottom) : textBottom,
      }))
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    if (titleRef.current) ro.observe(titleRef.current)
    return () => ro.disconnect()
  }, [hostRef, titleRef])

  return box
}

const ORB_BOX_H = { mascot: (470 / 440) * (440 / 342), sphere: 1.775 }
const ORB_HIDDEN = 0.4
const SCENE_HIDDEN = 0.26
const SCENE_TOP = 76 / 342

export function orbSizeFor(
  box: OrbBox | null,
  {
    view,
    scene,
    takeover,
  }: { view: "mascot" | "sphere"; scene: string | null; takeover: "install" | "colleagues" | null },
): number {
  if (!box) return 0
  if (takeover === "install") return Math.round(Math.min(128, box.w * 0.44))
  if (takeover) return Math.round(Math.min(108, box.w * 0.36))
  const hidden = scene ? SCENE_HIDDEN : ORB_HIDDEN
  const topRoom = scene ? SCENE_TOP : 0
  const byWidth = box.w * (view === "mascot" ? 0.74 : 0.62)
  const byHeight = (box.h - box.textBottom - 14) / ((1 - hidden) * ORB_BOX_H[view] + topRoom)
  const floor = 96
  return Math.round(Math.max(floor, Math.min(220, byWidth, byHeight)))
}
