import { PublicClientApplication, EventType, LogLevel } from "@azure/msal-browser"
import { signalsExpiry } from "./sessionExpiry"
import { sessionRestored, suspectSession, watchSession } from "./sessionHealth"
import { clearSessionCaches } from "./sessionCache"

function buildOrigin() {
  if (typeof window === "undefined") return "/"
  return window.location.origin + import.meta.env.BASE_URL
}

const TENANT_ID = import.meta.env.VITE_MSAL_TENANT_ID || "25885179-367d-4764-87d3-468af9d700f1"
const CLIENT_ID = import.meta.env.VITE_MSAL_CLIENT_ID || "8e97ab9d-c8b9-4257-8c4f-08337b56aae2"
export const OBO_SCOPE = `api://${CLIENT_ID}/access_as_user`

export const msalConfig = {
  auth: {
    clientId: CLIENT_ID,
    authority: `https://login.microsoftonline.com/${TENANT_ID}`,
    redirectUri: buildOrigin(),
    postLogoutRedirectUri: buildOrigin() + "login",
    navigateToLoginRequestUrl: false,
  },
  cache: {
    cacheLocation: "localStorage",
    storeAuthStateInCookie: false,
  },
  system: {
    loggerOptions: {
      logLevel: import.meta.env.DEV ? LogLevel.Warning : LogLevel.Error,
      piiLoggingEnabled: false,
      loggerCallback: () => {},
    },
  },
}

export const COPILOT_STUDIO_SCOPE = "https://api.powerplatform.com/CopilotStudio.Copilots.Invoke"

export const loginRequest = {
  scopes: [
    "User.Read",
    "GroupMember.Read.All",
    "openid",
    "profile",
    "email",
    "Calendars.Read",
    "Mail.Read",
    "Files.Read.All",
    "Sites.Read.All",
    "Mail.Send",
    "Calendars.Read.Shared",
    "Tasks.ReadWrite",
  ],
  prompt: "select_account",
  extraScopesToConsent: [COPILOT_STUDIO_SCOPE],
}

export const copilotStudioRequest = {
  scopes: [COPILOT_STUDIO_SCOPE],
}

export const DATAVERSE_URL = (
  import.meta.env.VITE_TYRO_DATAVERSE_URL || "https://demo-hr.crm4.dynamics.com"
).replace(/\/+$/, "")

export const isMsalConfigured = Boolean(CLIENT_ID)

export const MOCK_LOGGED_IN_KEY = "tyro-logged-in"

export const msalInstance = new PublicClientApplication(msalConfig)

let initPromise = null
export function ensureMsalInitialized() {
  if (!initPromise) {
    initPromise = msalInstance.initialize().then(() => {
      const accounts = msalInstance.getAllAccounts()
      if (accounts.length > 0 && !msalInstance.getActiveAccount()) {
        msalInstance.setActiveAccount(accounts[0])
      }
    })
  }
  return initPromise
}

msalInstance.addEventCallback((event) => {
  if (event.eventType === EventType.LOGIN_SUCCESS && event.payload?.account) {
    msalInstance.setActiveAccount(event.payload.account)
    sessionRestored()
    try {
      sessionStorage.setItem("tyro-fresh-login", "1")
    } catch {
    }
    import("@/lib/myPhoto")
      .then((m) => m.markPhotoDue(localStorage, event.payload.account.homeAccountId))
      .catch(() => {})
  }
  if (
    event.eventType === EventType.ACQUIRE_TOKEN_FAILURE &&
    signalsExpiry(event.error, event.interactionType)
  ) {
    suspectSession(msalInstance, Date.now(), undefined, event.error)
  }
  if (event.eventType === EventType.LOGOUT_SUCCESS) {
    msalInstance.setActiveAccount(null)
    sessionRestored()
    clearSessionCaches()
  }
})

if (isMsalConfigured) watchSession(msalInstance)
