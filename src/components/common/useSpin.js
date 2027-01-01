import { useState } from "react"
import { normalizeAngle, shortestTurn } from "@/lib/imageRotate"

export function useSpin(angle, key) {
  const deg = normalizeAngle(angle)
  const [spin, setSpin] = useState({ key, deg, turn: deg })
  if (spin.key !== key) {
    setSpin({ key, deg, turn: deg })
    return deg
  }
  if (spin.deg !== deg) {
    const turn = spin.turn + shortestTurn(spin.deg, deg)
    setSpin({ key, deg, turn })
    return turn
  }
  return spin.turn
}
