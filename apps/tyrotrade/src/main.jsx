import { installGlobalErrorReporting } from "@/lib/errorReport"

if (typeof window !== "undefined") window.__TYRO_BOOT__ = 1

installGlobalErrorReporting()

import "@/lib/fixtures/boot"

import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import { MotionConfig } from "motion/react"
import { loadDictionary } from "@/data/dictionaries"
import { readInitialLocales } from "@/providers/LocaleProvider"
import { BrowserRouter } from "react-router-dom"
import { MsalProvider } from "@azure/msal-react"
import "@fontsource/kanit/700.css"
import "./index.css"
import "./styles/palettes-extra.css"
import "./styles/surfaces.css"
import "./styles/touch.css"
import "./styles/phone-pages.css"
import "@tyro/ui/index.css"
import "./styles/family.css"
import "./lib/inputModality"
import "generative-loaders/styles.css"
import App from "./App.jsx"
import { msalInstance, ensureMsalInitialized, isMsalConfigured, loginRequest } from "@/lib/msal"
import { applyDefaultsMigration } from "@/lib/defaultsMigration"
import { shouldAttemptSilentSso, attemptSilentSso, isExpectedSilentError } from "@/lib/silentSso"
import { isSessionAlive, clearLocalSession, reenterAfterLateVerdict } from "@/lib/sessionExpiry"
import { isMsalOwnedWindow, runMsalRedirectBridge } from "@/lib/msalRedirectBridge"
import { onNotificationAction } from "@/lib/notify/browserNotify"
import { requestOpenChat } from "@/lib/chatBus"
import "@/lib/pwaInstall"
import { ThemeProvider } from "@/providers/ThemeProvider"
import { LocaleProvider } from "@/providers/LocaleProvider"
import { PaletteProvider } from "@/providers/PaletteProvider"
import { ConfigProvider } from "@/providers/ConfigProvider"
import { TooltipProvider } from "@/components/ui/tooltip"

const MIRROR_ROUTES = ["/vessels", "/em-overview", "/data"]

const RELOAD_KEY = "tyrotrade-chunk-reload"
const RELOAD_COOLDOWN_MS = 10_000

window.addEventListener("vite:preloadError", (event) => {
  event.preventDefault()
  if (isMsalOwnedWindow()) return
  try {
    const last = Number(sessionStorage.getItem(RELOAD_KEY) || 0)
    if (Date.now() - last < RELOAD_COOLDOWN_MS) return
    sessionStorage.setItem(RELOAD_KEY, String(Date.now()))
  } catch {
    return
  }
  window.location.reload()
})


const basename = import.meta.env.BASE_URL.replace(/\/$/, "") || "/"

if (isMsalOwnedWindow()) {
  void runMsalRedirectBridge()
} else {
  applyDefaultsMigration()

  onNotificationAction((action) => requestOpenChat({ focusComposer: action === "reply" }))

  window.addEventListener("pageshow", (e) => {
    if (e.persisted && !document.getElementById("root")?.hasChildNodes()) {
      window.location.reload()
    }
  })

  const dictionaryReady = Promise.all(readInitialLocales().map(loadDictionary))

  let rendered = false
  async function renderApp() {
    if (rendered) return
    rendered = true
    await dictionaryReady
    createRoot(document.getElementById("root")).render(
      <StrictMode>
        <BrowserRouter basename={basename}>
          <MsalProvider instance={msalInstance}>
            <ThemeProvider>
              <PaletteProvider>
                <LocaleProvider>
                  <ConfigProvider>
                    <TooltipProvider delayDuration={150}>
                      { }
                      <MotionConfig reducedMotion="user">
                        <App />
                      </MotionConfig>
                    </TooltipProvider>
                  </ConfigProvider>
                </LocaleProvider>
              </PaletteProvider>
            </ThemeProvider>
          </MsalProvider>
        </BrowserRouter>
      </StrictMode>,
    )
    window.__tyroBootOk?.()
  }

  let justRedirected = false

  Promise.resolve()
    .then(() => ensureMsalInitialized())
    .then(() => msalInstance.handleRedirectPromise())
    .then(async (result) => {
      const hydration = import("@/freight/lib/storage/entityCache")
        .then(async (m) => {
          const account = msalInstance.getActiveAccount() ?? msalInstance.getAllAccounts()[0]
          await m.hydrateEntityCache(account?.homeAccountId ? `${account.homeAccountId}@${__TYRO_BUILD__}@${(await import("@tyro/world/datasets.js")).datasetId()}` : null)
          const [{ readCache }, { setLiveFxRates, FX_CACHE_KEY }, { needsFxRefresh }] = await Promise.all([
            import("@/freight/lib/storage/entityCache"),
            import("@/freight/lib/finance/fxRates"),
            import("@/freight/lib/finance/fxFreshness"),
          ])
          const entry = readCache(FX_CACHE_KEY)
          if (entry?.value?.[0]) setLiveFxRates(entry.value[0])
          if (!needsFxRefresh(entry)) return
          void (async () => {
            try {
              const [{ writeCache }, { fetchAllFxRates, fillMissing }] = await Promise.all([
                import("@/freight/lib/storage/entityCache"),
                import("@/freight/lib/finance/liveFx"),
              ])
              const rates = fillMissing(await fetchAllFxRates(), entry?.value?.[0])
              if (Object.keys(rates).length === 0) return
              setLiveFxRates(rates)
              writeCache(FX_CACHE_KEY, {
                fetchedAt: new Date().toISOString(),
                value: [rates],
              })
            } catch {
            }
          })()
        })
        .catch(() => {
        })
      const base = import.meta.env.BASE_URL || "/"
      const route = window.location.pathname.startsWith(base)
        ? window.location.pathname.slice(base.length - 1)
        : window.location.pathname
      if (MIRROR_ROUTES.some((r) => route === r || route.startsWith(`${r}/`))) {
        await Promise.race([hydration, new Promise((resolve) => setTimeout(resolve, 2000))])
      }
      if (result?.account) {
        justRedirected = true
        msalInstance.setActiveAccount(result.account)
        window.history.replaceState(null, "", import.meta.env.BASE_URL + "dashboard")
      }
      return null
    })
    .catch((err) => {
      const log = isExpectedSilentError(err) ? "info" : "warn"
      console[log]("[MSAL] redirect returned an error:", err?.errorCode || err?.message || err)
      return err || new Error("redirect failed with no error object")
    })
    .then(async (redirectError) => {
      const LATE = "late"
      const probe = isMsalConfigured && !justRedirected ? isSessionAlive(msalInstance) : null
      const sessionAlive = probe
        ? await Promise.race([
            probe,
            new Promise((resolve) => setTimeout(() => resolve(LATE), 1500)),
          ])
        : true
      if (sessionAlive === LATE) {
        probe
          .then((alive) => (alive ? false : reenterAfterLateVerdict(msalInstance)))
          .catch(() => {})
      } else if (!sessionAlive) {
        await clearLocalSession(msalInstance)
      }
      if (isMsalConfigured && shouldAttemptSilentSso({ msalInstance, redirectError })) {
        const navigating = await attemptSilentSso(msalInstance, loginRequest)
        if (navigating) return
      }
      renderApp()
    })
    .catch((err) => {
      console.warn("[boot] unexpected failure:", err?.message || err)
      renderApp()
    })
}
