import { createContext, useContext } from "react"

export const RequestDataContext = createContext({ leaves: null, expenses: null, advances: null })

export const useRequestData = () => useContext(RequestDataContext)
