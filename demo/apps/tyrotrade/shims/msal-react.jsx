// tyro Trade demosunda @azure/msal-react: oturum HER ZAMAN açık (Ömer Gümüş), giriş ekranı yok.
import { createContext, useContext, useMemo } from "react"
import { InteractionStatus } from "../../../shims/msal-browser.js"

const MsalContext = createContext(null)

export function MsalProvider({ instance, children }) {
  const value = useMemo(
    () => ({ instance, accounts: instance.getAllAccounts(), inProgress: InteractionStatus.None }),
    [instance],
  )
  return <MsalContext.Provider value={value}>{children}</MsalContext.Provider>
}

export function useMsal() {
  return useContext(MsalContext)
}

export function useIsAuthenticated() {
  return true
}

export function useAccount() {
  const ctx = useContext(MsalContext)
  return ctx?.accounts?.[0] ?? null
}

export function AuthenticatedTemplate({ children }) {
  return children
}

export function UnauthenticatedTemplate() {
  return null
}

export { MsalContext }
