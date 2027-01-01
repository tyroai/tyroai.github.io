import { createContext, useState } from "react"

export const PageDockContext = createContext(null)

export function usePageDockState() {
  const [target, setTarget] = useState(null)
  const [owner, setOwner] = useState(null)
  return { target, setTarget, owner, setOwner }
}
