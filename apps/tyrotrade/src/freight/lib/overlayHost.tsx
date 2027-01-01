import * as React from "react"

const OverlayHostContext = React.createContext<HTMLElement | null>(null)

export function useOverlayHost(): HTMLElement | null {
  const host = React.useContext(OverlayHostContext)
  return host ?? (typeof document === "undefined" ? null : document.body)
}

export function OverlayHostProvider({ children }: { children: React.ReactNode }) {
  const [host, setHost] = React.useState<HTMLElement | null>(null)
  return (
    <OverlayHostContext.Provider value={host}>
      {children}
      {
}
      <div ref={setHost} className="contents" />
    </OverlayHostContext.Provider>
  )
}
