import { createContext, useContext } from "react"

export const PHONE_VIEWS = ["kadran", "ozet", "akis", "kartlar"]

export const KadranPhoneContext = createContext(null)

export const useKadranPhone = () => useContext(KadranPhoneContext)
