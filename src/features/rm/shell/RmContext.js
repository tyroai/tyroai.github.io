import { createContext, useContext } from "react"

export const RmContext = createContext(null)

export function useRm() {
  const ctx = useContext(RmContext)
  if (!ctx) throw new Error("useRm: RmSection dışında")
  return ctx
}
