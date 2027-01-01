import { PublicClientApplication, EventType, LogLevel } from "@azure/msal-browser"

function buildOrigin() {
  if (typeof window === "undefined") return "/"
  return window.location.origin + import.meta.env.BASE_URL
}

const TENANT_ID = import.meta.env.VITE_MSAL_TENANT_ID || "25885179-367d-4764-87d3-468af9d700f1"
const CLIENT_ID = import.meta.env.VITE_MSAL_CLIENT_ID || "a87afffc-443d-406d-82f3-6466e498e1ca"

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
    "openid",
    "profile",
    "email",
    "Calendars.Read",
    "Mail.Read",
    "Files.Read.All",
    "Sites.Read.All",
    "Mail.Send",
    "Calendars.Read.Shared",
  ],
  prompt: "select_account",
  extraScopesToConsent: [COPILOT_STUDIO_SCOPE],
}

export const copilotStudioRequest = {
  scopes: [COPILOT_STUDIO_SCOPE],
}

export const DATAVERSE_URL =
  import.meta.env.VITE_TYRO_DATAVERSE_URL || "https://demo-hr.crm4.dynamics.com"
export const dataverseRequest = {
  scopes: [`${DATAVERSE_URL}/user_impersonation`],
}

export const FREIGHT_DATAVERSE_URL =
  import.meta.env.VITE_FREIGHT_DATAVERSE_URL || "https://demo-hr.crm4.dynamics.com"
export const freightRequest = {
  scopes: [`${FREIGHT_DATAVERSE_URL}/user_impersonation`],
}

export const isMsalConfigured = Boolean(CLIENT_ID)

export const MOCK_LOGGED_IN_KEY = "tyrotrade-logged-in"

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
    try {
      sessionStorage.setItem("tyrotrade-fresh-login", "1")
    } catch {
    }
  }
  if (event.eventType === EventType.LOGOUT_SUCCESS) {
    msalInstance.setActiveAccount(null)
    import("@/lib/warmStart")
      .then((m) => m.clearWarmCache())
      .catch(() => {})
    import("@/access/accessStore")
      .then((m) => m.clearAccessState())
      .catch(() => {})
    import("@/lib/bootstrapClient")
      .then((m) => m.clearBootstrap())
      .catch(() => {})
    import("@/freight/lib/storage/fixedCostsStore")
      .then((m) => m.clearFixedCosts())
      .catch(() => {})
    import("@/access/costCenterOwnersStore")
      .then((m) => m.clearCostCenterOwners())
      .catch(() => {})
    import("@/hooks/useIsInGroup")
      .then((m) => m.clearGroupMembershipCache())
      .catch(() => {
      })
    import("@/hooks/useIsUnderManager")
      .then((m) => m.clearManagerChainCache())
      .catch(() => {
      })
    import("@/hooks/useCalendarEvents")
      .then((m) => m.clearCalendarCache())
      .catch(() => {})
    import("@/hooks/useMailMessages")
      .then((m) => m.clearMailCache())
      .catch(() => {})
    import("@/hooks/usePeoplePhotos")
      .then((m) => m.clearPeoplePhotoCache())
      .catch(() => {})
    import("@/hooks/usePresence")
      .then((m) => m.clearPresenceCache())
      .catch(() => {})
    import("@/hooks/useMyProfileDetails")
      .then((m) => m.clearMyProfileCache())
      .catch(() => {})
    import("@/hooks/useDriveItems")
      .then((m) => m.clearDriveCache())
      .catch(() => {})
    import("@/hooks/useDriveThumbnail")
      .then((m) => m.clearThumbnailCache())
      .catch(() => {})
    import("@/hooks/useDrivePreview")
      .then((m) => m.clearPreviewCache())
      .catch(() => {})
    import("@/hooks/useRecentPeople")
      .then((m) => m.clearRecentPeopleCache())
      .catch(() => {})
    import("@/hooks/useMailBody")
      .then((m) => m.clearMailBodyCache())
      .catch(() => {})
    import("@/hooks/useMailImages")
      .then((m) => m.clearMailImageCache())
      .catch(() => {})
    import("@/lib/onenote/contentCache")
      .then((m) => m.clearOneNoteCache())
      .catch(() => {})
    import("@/lib/chatBus")
      .then((m) => m.clearPendingAsk())
      .catch(() => {})
  }
})
