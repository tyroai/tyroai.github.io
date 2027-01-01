import { createContext, useContext } from "react"

export const SelfServiceV2 = createContext(null)

export const useSelfServiceV2 = () => useContext(SelfServiceV2)
