import { createContext, useContext } from "react"

export const ControlActions = createContext({
  close: () => {},
  go: () => {},
  openNotchEdit: () => {},
})

export const useControlActions = () => useContext(ControlActions)
