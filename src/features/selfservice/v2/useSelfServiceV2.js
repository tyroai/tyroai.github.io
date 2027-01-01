import { createContext, useContext } from "react"

/** Self Servis v2 bağlamı (`SelfServiceV2Context.jsx` kurar); bağlamın dışında `null`. */
export const SelfServiceV2 = createContext(null)

/**
 * v2 sayfasında `{ company, setCompany, options, loading, categoryOf, create, units, wantUnits… }`,
 * değilse `null`.
 */
export const useSelfServiceV2 = () => useContext(SelfServiceV2)
