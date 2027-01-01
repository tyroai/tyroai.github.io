window.__TYRO_BOOT__ = 1

import { lazy, StrictMode, Suspense } from "react"
import { createRoot } from "react-dom/client"
import { BrowserRouter } from "react-router-dom"
import { MsalProvider } from "@azure/msal-react"
import "@fontsource/kanit/700.css"
import "./index.css"
import "generative-loaders/styles.css"
import { AuthGate } from "./AuthGate.jsx"
import { warmBootChunk } from "@/lib/bootChunks"
import { bootHint } from "@/lib/bootHint"
import { readDevAuthBypass } from "@/lib/devAuth"
import { msalInstance, ensureMsalInitialized, isMsalConfigured, loginRequest } from "@/lib/msal"
import { shouldAttemptSilentSso, attemptSilentSso, isExpectedSilentError } from "@/lib/silentSso"
import { isSessionAlive, clearLocalSession } from "@/lib/sessionExpiry"
import { onNotificationAction } from "@/lib/notify/browserNotify"
import { requestOpenChat } from "@/lib/chatBus"
import { startRestMode } from "@/lib/restMode"
import { applyCacheMigration } from "@/lib/cacheMigration"
import { applyDensity } from "@/lib/density"
import { isMsalOwnedWindow, runMsalRedirectBridge } from "@/lib/msalRedirectBridge"
import { ThemeProvider } from "@/providers/ThemeProvider"
import { LocaleProvider } from "@/providers/LocaleProvider"
import { PaletteProvider } from "@/providers/PaletteProvider"
import { TooltipProvider } from "@/components/ui/tooltip"
import { ErrorBoundary } from "@/components/common/ErrorBoundary"
import { watchUncaughtErrors } from "@/lib/clientErrors"
import { chosenLocale, loadDictionary } from "@/lib/i18nDictionaries"
import "@/lib/pwaInstall"

const DevDataToggle = import.meta.env.DEV ? lazy(() => import("@/dev/worstCase/DataToggle")) : null

const basename = import.meta.env.BASE_URL.replace(/\/$/, "") || "/"

if (isMsalOwnedWindow()) {
  void runMsalRedirectBridge()
} else {
  applyCacheMigration()

  applyDensity()

  onNotificationAction((action) => requestOpenChat({ focusComposer: action === "reply" }))

  startRestMode()

  window.addEventListener("pageshow", (e) => {
    if (e.persisted && !document.getElementById("root")?.hasChildNodes()) {
      window.location.reload()
    }
  })

  const dictionaryReady = loadDictionary(
    chosenLocale() ?? (bootHint() === "app" ? "tr" : "en"),
  ).catch(() => null)
  warmBootChunk({ signedIn: readDevAuthBypass() })
  watchUncaughtErrors()
  const start = () => dictionaryReady.then(renderApp)

  let rendered = false
  function renderApp() {
    if (rendered) return
    rendered = true
    createRoot(document.getElementById("root")).render(
      <StrictMode>
        { }
        <ErrorBoundary scope="app">
          <BrowserRouter basename={basename}>
            <MsalProvider instance={msalInstance}>
              <ThemeProvider>
                <PaletteProvider>
                  <LocaleProvider>
                    <TooltipProvider delayDuration={150}>
                      <AuthGate />
                      {DevDataToggle && (
                        <Suspense fallback={null}>
                          <DevDataToggle />
                        </Suspense>
                      )}
                    </TooltipProvider>
                  </LocaleProvider>
                </PaletteProvider>
              </ThemeProvider>
            </MsalProvider>
          </BrowserRouter>
        </ErrorBoundary>
      </StrictMode>,
    )
    window.__tyroBootOk?.()
  }

  let justRedirected = false

  Promise.resolve()
    .then(() => ensureMsalInitialized())
    .then(() => msalInstance.handleRedirectPromise())
    .then((result) => {
      if (result?.account) {
        justRedirected = true
        msalInstance.setActiveAccount(result.account)
        window.history.replaceState(null, "", import.meta.env.BASE_URL + "myspace")
      }
      if (msalInstance.getAllAccounts().length > 0) warmBootChunk({ signedIn: true })
      return null
    })
    .catch((err) => {
      const log = isExpectedSilentError(err) ? "info" : "warn"
      console[log]("[MSAL] redirect returned an error:", err?.errorCode || err?.message || err)
      return err || new Error("redirect failed with no error object")
    })
    .then(async (redirectError) => {
      const sessionAlive =
        isMsalConfigured && !justRedirected
          ? await Promise.race([
              isSessionAlive(msalInstance),
              new Promise((resolve) => setTimeout(() => resolve(true), 1500)),
            ])
          : true
      if (!sessionAlive) {
        await clearLocalSession(msalInstance)
      }
      if (isMsalConfigured && shouldAttemptSilentSso({ msalInstance, redirectError })) {
        const navigating = await attemptSilentSso(msalInstance, loginRequest)
        if (navigating) return
      }
      start()
    })
    .catch((err) => {
      console.warn("[boot] unexpected failure:", err?.message || err)
      start()
    })
}
