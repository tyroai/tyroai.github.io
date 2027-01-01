import { createContext, useContext } from "react"

/** Sayfanın ortakları: belge, yazım (`lib/words`), seçim ve metin. */
export const ReportContext = createContext(null)
export const useReport = () => useContext(ReportContext)
