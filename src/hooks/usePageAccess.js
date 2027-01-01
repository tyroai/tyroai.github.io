import { useMemo } from "react"
import { useMsal } from "@azure/msal-react"
import { useIsAppAdmin } from "@/hooks/useAuthorizations"
import { readDevAppAdmin } from "@/lib/devAuth"
import { pageAccessFor } from "@/lib/pageAccess"

export function usePageAccess() {
  const { accounts } = useMsal()
  const upn = accounts[0]?.username ?? ""
  const appAdmin = useIsAppAdmin()
  const isAppAdmin = readDevAppAdmin() ? true : appAdmin
  return useMemo(() => pageAccessFor({ upn, isAppAdmin }), [upn, isAppAdmin])
}
