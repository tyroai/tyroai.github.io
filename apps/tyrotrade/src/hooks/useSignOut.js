import { useMsal } from "@azure/msal-react"
import { useNavigate } from "react-router-dom"
import { isMsalConfigured, MOCK_LOGGED_IN_KEY } from "@/lib/msal"
import { markSignedOut } from "@/lib/silentSso"
import { clearAlertsRanFlag } from "@/lib/alertsStore"
import { endAppSession } from "@/lib/appSession"

export function useSignOut() {
  const { instance } = useMsal()
  const navigate = useNavigate()

  return async function signOut() {
    clearAlertsRanFlag()
    endAppSession()
    if (isMsalConfigured) {
      const account = instance.getActiveAccount() ?? undefined
      markSignedOut()
      await instance.logoutRedirect({ account }).catch(() => {
        instance.setActiveAccount(null)
        navigate("/login")
      })
      return
    }
    window.sessionStorage.removeItem(MOCK_LOGGED_IN_KEY)
    navigate("/login")
  }
}
