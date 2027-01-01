import { loginRequest } from "@/lib/msal"
import { clearLocalSession } from "@/lib/sessionExpiry"
import { attemptSilentSso } from "@/lib/silentSso"

export async function reconnectSession(instance) {
  await clearLocalSession(instance)
  if (!(await attemptSilentSso(instance, loginRequest))) window.location.assign("/login")
}
