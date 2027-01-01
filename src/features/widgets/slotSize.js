import { createContext, useContext } from "react"

export const SlotSizeContext = createContext(null)

export const useSlotSize = () => useContext(SlotSizeContext)

export function slotSize(zone, wide, single = false) {
  if (zone === "left") return "big"
  if (single) return null
  return wide ? "big" : "mini"
}
