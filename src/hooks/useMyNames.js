import { useMemo } from "react"
import { useMsal } from "@azure/msal-react"

export function useMyNames() {
  const { accounts } = useMsal()
  const account = accounts[0]
  return useMemo(() => {
    const claims = account?.idTokenClaims ?? {}
    const full =
      claims.given_name && claims.family_name ? `${claims.given_name} ${claims.family_name}` : null
    return [account?.name, claims.name, full].filter(Boolean)
  }, [account])
}
