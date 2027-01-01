import { createContext, useContext } from "react"

export const DockBarContext = createContext(null)

export const useDockBar = () => useContext(DockBarContext)
