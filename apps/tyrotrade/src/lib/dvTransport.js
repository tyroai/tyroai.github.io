import { DATAVERSE_URL, FREIGHT_DATAVERSE_URL } from "./msal"
import { tradeAuthHeaders } from "./tradeApi"

/**
 * Dataverse'e giden bütün entity istekleri (genel istemci, freight okuma ve yazma) buradan geçer.
 * Canlıda istek ara servisin aktarıcısından (`/api/dv/…`) gider: servis isteği KİŞİNİN KENDİSİ olarak
 * (OBO) Dataverse'e iletir — yetki ve kota yine kişinin; tablo/alan adları ve adres takma ad olarak
 * gelir, servis çözer. Geliştirmede tarayıcıdan doğrudan, kişinin Dataverse belirteciyle.
 * Belge: docs/integrations/ara-servis.md.
 */

// Canlıda her zaman ara servis: pakette gerçek adres yok, yalnız yer tutucu (scripts/aliasPlugin.mjs).
// Geliştirmede doğrudan; ara servisi denemek için localStorage `tyrotrade-dv-via-api` = "1".
export const DV_VIA_API_KEY = "tyrotrade-dv-via-api"

// Geçici olarak KAPALI (vite.config.js › DV_ALIAS ile birlikte): F&O'nun ağır sorguları ara servisin
// süre sınırına takılıp bütün istekleri kilitliyordu. Açmak için ikisi birlikte `true`.
const DV_VIA_API_IN_PROD = false

export function dvViaApi() {
  if (import.meta.env.PROD) return DV_VIA_API_IN_PROD
  try {
    const v = localStorage.getItem(DV_VIA_API_KEY)
    if (v === "1") return true
    if (v === "0") return false
  } catch {
    /* okunamayan depolama: varsayılan */
  }
  return false
}

const BASES = [...new Set([DATAVERSE_URL, FREIGHT_DATAVERSE_URL])]
  .filter(Boolean)
  .map((u) => `${String(u).replace(/\/+$/, "")}/api/data/v9.2/`)

/** Dataverse adresini aktarıcı adresine çevirir; tanımadığı adreste `null`. */
export function dvProxyUrl(url) {
  const base = BASES.find((b) => String(url).startsWith(b))
  return base ? `/api/dv/${String(url).slice(base.length)}` : null
}

const sessionExpired = () =>
  new Response(JSON.stringify({ error: { code: "session-expired", message: "session-expired" } }), {
    status: 401,
    headers: { "Content-Type": "application/json" },
  })

/**
 * `fetch` yerine: çağıran Dataverse belirtecini `Authorization`a koymuş olabilir; aktarıcı
 * yolunda o başlık atılır, yerine ara servisin kimlik başlıkları konur.
 */
export async function dvFetch(url, init = {}) {
  const proxied = dvViaApi() ? dvProxyUrl(url) : null
  if (!proxied) return fetch(url, init)
  const auth = await tradeAuthHeaders()
  if (!auth) return sessionExpired()
  const headers = new Headers(init.headers)
  headers.delete("Authorization")
  for (const [k, v] of Object.entries(auth)) headers.set(k, v)
  let res = await fetch(proxied, { ...init, headers })
  // Kimlik belgesinin süresi dolduysa bir kez tazele (gövde akış değilse yeniden gönderilebilir).
  if (res.status === 401 && !(init.body instanceof ReadableStream)) {
    const err = await res.clone().json().catch(() => null)
    if (err?.error === "session-expired") {
      const fresh = await tradeAuthHeaders(true)
      if (!fresh) return sessionExpired()
      for (const [k, v] of Object.entries(fresh)) headers.set(k, v)
      res = await fetch(proxied, { ...init, headers })
    }
  }
  return res
}
