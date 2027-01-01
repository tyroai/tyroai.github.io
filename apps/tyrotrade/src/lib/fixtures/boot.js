import { msalInstance } from "@/lib/msal"
import { demoAssistant } from "./demoAssistant"
import { matchDataverse, routeDataverse } from "./router"
import { routeService } from "./demoServices"

/**
 * DEMO: giriş yok, bütün veri kurgusal.
 *
 * Kaynağın "örnek veri modu" burada HER ZAMAN açık: MSAL örneği Ömer Gümüş'ü
 * döndürür, Dataverse istekleri `router.js`te kurgusal tablolardan (demoData.js)
 * cevaplanır, Graph / tyroTrade API / sohbet servisleri sahte cevaplar verir
 * (demoServices.js). Hiçbir istek kurum servislerine gitmez.
 */

export const FIXTURE_ACCOUNT = {
  homeAccountId: "0d3f9a52-6b1e-4c7a-9e21-5a8c3f1b7d01.6f2b8c1d-3a4e-4f5b-8c9d-0e1f2a3b4c5d",
  localAccountId: "0d3f9a52-6b1e-4c7a-9e21-5a8c3f1b7d01",
  environment: "login.microsoftonline.com",
  tenantId: "6f2b8c1d-3a4e-4f5b-8c9d-0e1f2a3b4c5d",
  username: "omer.gumus@tyrotech.example",
  name: "Ömer Gümüş",
  idTokenClaims: {
    preferred_username: "omer.gumus@tyrotech.example",
    name: "Ömer Gümüş",
    email: "omer.gumus@tyrotech.example",
    oid: "0d3f9a52-6b1e-4c7a-9e21-5a8c3f1b7d01",
    tid: "6f2b8c1d-3a4e-4f5b-8c9d-0e1f2a3b4c5d",
    groups: [],
  },
}

// Demo belirteci: JWT biçiminde (bazı kodlar yükü çözüyor), imzasız.
function b64(obj) {
  return btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(obj)))).replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_")
}
const TOKEN = `${b64({ alg: "none", typ: "JWT" })}.${b64({
  ...FIXTURE_ACCOUNT.idTokenClaims,
  upn: FIXTURE_ACCOUNT.username,
  exp: Math.floor(Date.now() / 1000) + 86400,
})}.demo`

function fakeToken() {
  return {
    accessToken: TOKEN,
    idToken: TOKEN,
    account: FIXTURE_ACCOUNT,
    scopes: [],
    expiresOn: new Date(Date.now() + 3600_000),
    tokenType: "Bearer",
    fromCache: true,
    authority: `https://login.microsoftonline.com/${FIXTURE_ACCOUNT.tenantId}`,
    uniqueId: FIXTURE_ACCOUNT.localAccountId,
    tenantId: FIXTURE_ACCOUNT.tenantId,
    idTokenClaims: FIXTURE_ACCOUNT.idTokenClaims,
  }
}

// Çıkış: ana demoya dön.
const leave = async () => {
  window.location.href = "/"
}

function patchMsal() {
  const i = msalInstance
  i.getActiveAccount = () => FIXTURE_ACCOUNT
  i.getAllAccounts = () => [FIXTURE_ACCOUNT]
  i.getAccount = () => FIXTURE_ACCOUNT
  i.getAccountByHomeId = () => FIXTURE_ACCOUNT
  i.getAccountByUsername = () => FIXTURE_ACCOUNT
  i.getAccountByLocalId = () => FIXTURE_ACCOUNT
  i.setActiveAccount = () => {}
  i.acquireTokenSilent = async () => fakeToken()
  i.ssoSilent = async () => fakeToken()
  i.acquireTokenPopup = async () => fakeToken()
  i.acquireTokenRedirect = async () => {}
  i.loginRedirect = async () => {}
  i.loginPopup = async () => fakeToken()
  i.logoutRedirect = leave
  i.logoutPopup = leave
  i.logout = leave
  i.handleRedirectPromise = async () => null
}

function patchFetch() {
  const real = window.fetch.bind(window)
  window.fetch = async (input, init) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url
    const dv = matchDataverse(url)
    if (dv !== null) return routeDataverse(dv, init ?? {})
    const res = await routeService(url, init ?? {})
    if (res) return res
    return real(input, init)
  }
}

// Sahte sohbet istemcisi (demo/mock/copilot.js) senaryoyu buradan okur; ilk soruda kurulur.
window.__DEMO__ = window.__DEMO__ ?? {}
Object.defineProperty(window.__DEMO__, "dataset", {
  configurable: true,
  get: () => ({ assistant: demoAssistant() }),
})

patchMsal()
patchFetch()
window.__TYRO_FIXTURES__ = true

// Sıradaki dosyalar baştan birlikte istenir. Uygulama onları birbirini bekleyerek ister; yavaş bağlantıda her sıra
// bir gidiş dönüş demek. Burada yalnız indirilirler, kullanan yine kendi zamanında ister.
const soon = (load) => void load().catch(() => {})
soon(() => import("@/freight/lib/definitions/definitionsLoader"))
soon(() => import("@/freight/lib/dataverse/v2/refreshV2"))
if (/^\/(dashboard\/?)?$/.test(location.pathname.slice(import.meta.env.BASE_URL.length - 1) || "/")) soon(() => import("@tyro/trade-home/Home.jsx"))
