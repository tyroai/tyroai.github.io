import { createContext, useContext, useEffect, useId } from "react"

export const ExportRegistryContext = createContext(null)

export function useRegisterSheet(sheet) {
  const registry = useContext(ExportRegistryContext)
  const id = useId()
  useEffect(() => {
    if (!registry || !sheet) return undefined
    registry.set(id, sheet)
    return () => registry.delete(id)
  })
}
