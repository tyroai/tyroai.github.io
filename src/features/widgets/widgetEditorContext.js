import { createContext, useContext } from "react"

export const WidgetEditorContext = createContext(null)

export const useWidgetEditor = () => useContext(WidgetEditorContext)
