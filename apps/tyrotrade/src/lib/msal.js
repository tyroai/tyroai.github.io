import { PublicClientApplication, EventType, LogLevel } from "@azure/msal-browser"

// Redirect URI is derived from window.location.origin + Vite's BASE_URL, so
// it stays correct across:
//   - dev (http://localhost:5173/)
//   - the custom domain (https://tyroai.github.io/tyrotrade/)
//   - any future legacy fallback under a subpath
// The Azure AD app registration must list every origin that actually serves
// the SPA in its SPA redirect URI list — currently localhost, the custom
// domain, and the legacy tyrotech-ai.github.io/tyro path.
function buildOrigin() {
  if (typeof window === "undefined") return "/"
  return window.location.origin + import.meta.env.BASE_URL
}

// Defaults baked in so the SPA also works when env vars aren't loaded (e.g. GH Pages
// build without a .env file). Override via VITE_MSAL_* if a different tenant/app is used.
// Note: SPA client IDs are not secrets — they ship in the bundle and are tied to
// allowed redirect URIs in Azure AD.
const TENANT_ID = import.meta.env.VITE_MSAL_TENANT_ID || "6f2b8c1d-3a4e-4f5b-8c9d-0e1f2a3b4c5d"
const CLIENT_ID = import.meta.env.VITE_MSAL_CLIENT_ID || "00000000-0000-4000-8000-000000000ade"

export const msalConfig = {
  auth: {
    clientId: CLIENT_ID,
    authority: `https://login.microsoftonline.com/${TENANT_ID}`,
    redirectUri: buildOrigin(),
    postLogoutRedirectUri: buildOrigin() + "login",
    navigateToLoginRequestUrl: false,
  },
  cache: {
    // localStorage so tokens survive tab close; sessionStorage if you want per-session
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
  // `GroupMember.Read.All` and `User.Read.All` (useIsInGroup / useIsUnderManager)
  // are deliberately NOT here. Both require admin consent, and an unconsented
  // admin-consent scope in the LOGIN request turns the whole sign-in into an
  // "Approval required" wall — nobody gets into the app at all. The "TYRO Trade
  // Web App" registration (31e375e5-…) does not have them granted. The hooks ask
  // for them on their own via acquireTokenSilent: until admin consent is granted
  // they throw InteractionRequired and the hooks fail closed. Feature degrades;
  // login never breaks. Keep any future admin-consent scope out of loginRequest
  // for the same reason.
  //
  // Since 2026-08-29 nothing user-facing is GATED on either: /settings is
  // opened by `canOpenRoute` (the local policy) and the trader agent's lock is
  // gone. The only surface left on the manager chain is AgentActivity's seconds
  // counter — a diagnostic, so a failed lookup costs nothing.
  //
  // `Calendars.Read` / `Mail.Read` ARE here, and that is not a contradiction
  // of the rule above: both are granted tenant-wide AND neither requires
  // admin consent, so they add no prompt and cannot wall sign-in. They have
  // to ride the login because the header panels' silent acquisition for a
  // scope the session never carried falls back to a hidden iframe, and
  // third-party-cookie blocking kills that iframe — the token has to come
  // from the interactive sign-in itself. If either is ever revoked in the
  // portal, take it back out of this list before the next deploy.
  // `Files.Read.All` / `Sites.Read.All` (dosya paneli) aynı gerekçeyle burada:
  // 2026-08-19'da kiracıda yönetici onayıyla verildiler, ikisi de zaten
  // yönetici onayı GEREKTİRMİYOR, dolayısıyla girişe ek bir istem koymuyor ve
  // kimseyi duvara çarpamazlar. Girişte olmaları şart, çünkü oturumun hiç
  // taşımadığı bir kapsamın sessiz yenilenmesi gizli iframe'e düşüyor ve
  // üçüncü taraf çerez kuralları onu kesiyor — panel "erişilemiyor" diyordu
  // (telefonda ölçüldü). Portalda geri alınırlarsa bu listeden de çıkarılmalı.
  scopes: [
    "User.Read",
    "openid",
    "profile",
    "email",
    "Calendars.Read",
    "Mail.Read",
    "Files.Read.All",
    "Sites.Read.All",
    // `Mail.Send` (dosya panelinden doğrudan gönderim) 2026-08-21'de kiracıda
    // verildi. Yönetici onayı GEREKTİRMEZ, yani girişe ek bir istem koymaz ve
    // kimseyi duvara çarpamaz; girişte olması ise şart, çünkü oturumun hiç
    // taşımadığı bir kapsam ancak gizli iframe ile yenilenebiliyor ve üçüncü
    // taraf çerez kuralları onu kesiyor. Portalda geri alınırsa BURADAN DA
    // çıkarılmalı — yoksa giriş "Approval required" duvarına döner.
    "Mail.Send",
    // `Mail.Send.Shared` (uyarı postasının PAYLAŞILAN kutudan gönderilmesi, `ALERTS.mailFrom`) girişten
    // ÇIKARILDI: `mailFrom` boş, posta kişinin kendi kutusundan gidiyor ve haftalık iş uygulama kimliğiyle
    // ayrı çalışıyor. Ortak kutu açılırsa izin Entra kaydına eklenip BURAYA geri konmalı.
    // `Calendars.Read.Shared` — başkasının SANA paylaştığı takvimi okumak için.
    // `Calendars.Read` yalnızca kendi takvimini kapsar; paylaşılmış bir takvim
    // onunla 403 döner. 2026-08-21'de kiracıda verildi, yönetici onayı
    // gerektirmiyor. Aynı kural: verilmişse girişe binmeli, geri alınırsa
    // buradan da çıkarılmalı.
    "Calendars.Read.Shared",
  ],
  prompt: "select_account",
  extraScopesToConsent: [COPILOT_STUDIO_SCOPE],
}

export const copilotStudioRequest = {
  scopes: [COPILOT_STUDIO_SCOPE],
}

// Dataverse Web API (tyro ortamı): tyroTrade'in tabloları (yetki, tanımlar, K&Z, Yenilikler) ve
// tyroAI'nin katalog / yetki tabloları. SPA kaydında "Dynamics CRM > user_impersonation" izni gerekir.
// Değişken adı bilerek yeni: eski VITE_DATAVERSE_URL TYRO'yu gösteriyordu; yerel .env'de kalmışsa okunmaz.
export const DATAVERSE_URL =
  import.meta.env.VITE_TYRO_DATAVERSE_URL || "https://tyrotech-demo.crm4.dynamics.com"
export const dataverseRequest = {
  scopes: [`${DATAVERSE_URL}/user_impersonation`],
}

// ERP verisi (freight sayfaları, mserp_* sanal tabloları) aynı ortamda; adres ayrı tutulur, çünkü
// freight istemcisi kendi değişkenini okur. loginRequest'e EKLENMEZ (bkz. oradaki not), ilk
// kullanımda sessizce alınır.
export const FREIGHT_DATAVERSE_URL =
  import.meta.env.VITE_FREIGHT_DATAVERSE_URL || "https://tyrotech-demo.crm4.dynamics.com"
export const freightRequest = {
  scopes: [`${FREIGHT_DATAVERSE_URL}/user_impersonation`],
}

export const isMsalConfigured = Boolean(CLIENT_ID)

// sessionStorage flag used ONLY when MSAL isn't configured (mock / dev login).
// Single source of truth shared by App, LoginPage and NavUser.
export const MOCK_LOGGED_IN_KEY = "tyrotrade-logged-in"

export const msalInstance = new PublicClientApplication(msalConfig)

// Initialize the instance and pick up the active account if one exists in cache.
// Must be awaited before any login/account calls.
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

// Keep active account in sync with login / logout events
msalInstance.addEventCallback((event) => {
  if (event.eventType === EventType.LOGIN_SUCCESS && event.payload?.account) {
    msalInstance.setActiveAccount(event.payload.account)
  }
  if (event.eventType === EventType.LOGOUT_SUCCESS) {
    msalInstance.setActiveAccount(null)
    // Wipe the in-memory group-membership AND manager-chain caches so a
    // different user signing into the same browser doesn't inherit the
    // previous user's "is admin" / "reports to X" verdict. Dynamic imports
    // avoid a cyclic module init (both hooks import ensureMsalInitialized
    // from THIS file).
    // Isıtılmış Copilot konuşması ve belirteci: konuşma kimliği o
    // kullanıcıya ait, başka bir hesaba devredilemez.
    import("@/lib/warmStart")
      .then((m) => m.clearWarmCache())
      .catch(() => {})
    // Yetki satırı: aynı tarayıcıda giren bir sonraki kişi öncekinin yetkisini görmesin.
    import("@/access/accessStore")
      .then((m) => m.clearAccessState())
      .catch(() => {})
    import("@/lib/bootstrapClient")
      .then((m) => m.clearBootstrap())
      .catch(() => {})
    // Sabit Giderler fiş satırlarının kişiye bağlı kopyası (cari adı, tutar).
    import("@/freight/lib/storage/fixedCostsStore")
      .then((m) => m.clearFixedCosts())
      .catch(() => {})
    import("@/access/costCenterOwnersStore")
      .then((m) => m.clearCostCenterOwners())
      .catch(() => {})
    import("@/hooks/useIsInGroup")
      .then((m) => m.clearGroupMembershipCache())
      .catch(() => {
        // best effort — if the hook isn't reachable, the cache is gone
        // when the SPA re-mounts anyway
      })
    import("@/hooks/useIsUnderManager")
      .then((m) => m.clearManagerChainCache())
      .catch(() => {
        // best effort — see above
      })
    // Header panels hold calendar entries and mail subjects in memory; a
    // different user signing into the same browser must not inherit them.
    import("@/hooks/useCalendarEvents")
      .then((m) => m.clearCalendarCache())
      .catch(() => {})
    import("@/hooks/useMailMessages")
      .then((m) => m.clearMailCache())
      .catch(() => {})
    // Attendee profile photos are other people's PII under the same rule.
    // NOT: `.catch()` her zincire AYRI yazılır. Bir zamanlar peoplePhotos
    // zincirinin sonunda catch yoktu ve presence'ınkinde iki tane vardı —
    // satır sonundaki ASI yüzünden ikinci catch yanlış zincire takılmıştı,
    // yani fotoğraf temizliği patlarsa yakalanmamış bir reddedilme kalıyordu.
    import("@/hooks/usePeoplePhotos")
      .then((m) => m.clearPeoplePhotoCache())
      .catch(() => {})
    import("@/hooks/usePresence")
      .then((m) => m.clearPresenceCache())
      .catch(() => {})
    // "Profilim" sayfasının dizin kaydı (görev, departman, ofis, telefon) —
    // kullanıcının kendi PII'sı, aynı kural.
    import("@/hooks/useMyProfileDetails")
      .then((m) => m.clearMyProfileCache())
      .catch(() => {})
    // Dosya paneli: klasör listeleri, dosya adları ve küçük resimler. Aynı
    // kural — bunlar da kullanıcının kurumsal içeriği.
    import("@/hooks/useDriveItems")
      .then((m) => m.clearDriveCache())
      .catch(() => {})
    import("@/hooks/useDriveThumbnail")
      .then((m) => m.clearThumbnailCache())
      .catch(() => {})
    import("@/hooks/useDrivePreview")
      .then((m) => m.clearPreviewCache())
      .catch(() => {})
    // Alıcı önerileri: yazıştığın kişilerin adları ve adresleri — PII.
    import("@/hooks/useRecentPeople")
      .then((m) => m.clearRecentPeopleCache())
      .catch(() => {})
    // Posta okuyucusunun gövdeleri ve gömülü görselleri: başkasının yazdığı metin, aynı kural.
    import("@/hooks/useMailBody")
      .then((m) => m.clearMailBodyCache())
      .catch(() => {})
    import("@/hooks/useMailImages")
      .then((m) => m.clearMailImageCache())
      .catch(() => {})
    // OneNote: sayfa listesi ve sayfa içerikleri (kişisel notlar), aynı kural.
    import("@/lib/onenote/contentCache")
      .then((m) => m.clearOneNoteCache())
      .catch(() => {})
    // A parked "prepare for this meeting" question carries the meeting's
    // subject and organizer — sessionStorage survives logoutRedirect in the
    // same tab, and the chat auto-sends whatever it finds parked.
    import("@/lib/chatBus")
      .then((m) => m.clearPendingAsk())
      .catch(() => {})
  }
})
