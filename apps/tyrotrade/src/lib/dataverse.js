import { InteractionRequiredAuthError } from "@azure/msal-browser"
import { msalInstance, dataverseRequest, DATAVERSE_URL } from "./msal"
import { dvFetch, dvViaApi } from "./dvTransport"

const API_BASE = `${DATAVERSE_URL}/api/data/v9.2`

/**
 * Hatanın KULLANICIYA ne dediğini ayıran kod (freight'teki
 * `dataverseErrorKind` ile aynı fikir, burada hatanın kendisine yazılı).
 *
 *   session-expired  çözüm KULLANICIDA: çıkış yap, tekrar gir
 *   forbidden        çözüm YÖNETİCİDE: Dataverse yetkisi
 *   (kodsuz)         ağ/bilinmeyen — liste son bilinen hâlinde kalır
 */
export const DV_SESSION_EXPIRED = "session-expired"
export const DV_FORBIDDEN = "forbidden"
// tyroAI'nin katalogu; tyroTrade yalnız okur, sahibi tyroAI.
const TABLE = "tyro_launcherapps"

// tyro_type seçenek değerleri (tyroAI katalogu)
export const TYPE_AGENT = 100000000
export const TYPE_AI_APP = 100000001
export const TYPE_BUSINESS_APP = 100000002

// Dataverse record ids are GUIDs. Client-generated fallback ids (makeId) and the
// static seed ids are NOT — using one as an OData key (PATCH/DELETE) returns 400.
// Used to decide create-vs-update and to skip remote calls on local-only rows.
export function isGuid(value) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    String(value ?? ""),
  )
}

async function getToken() {
  const account = msalInstance.getActiveAccount()
  if (!account) throw new Error("No active MSAL account")
  try {
    const result = await msalInstance.acquireTokenSilent({
      ...dataverseRequest,
      account,
    })
    return result.accessToken
  } catch (err) {
    // Silent renewal failed (refresh token expired or Dataverse consent missing).
    // We deliberately do NOT auto-trigger an interactive redirect from a background
    // data call — that would yank the whole page to AAD without user action. Surface
    // a clear error so ConfigProvider falls back to cached/seed and CRUD shows a real
    // failure; reconnecting requires an explicit sign-out / sign-in.
    if (err instanceof InteractionRequiredAuthError) {
      const wrapped = new Error(
        "Dataverse session expired — sign out and sign in again to reconnect.",
        { cause: err },
      )
      // ⚠️ MESAJ TEŞHİSTİR, ARAYÜZ METNİ DEĞİL. Bu cümle bir dönem ekranda
      // OLDUĞU GİBİ basılıyordu: İngilizce, dört dilde de aynı, ve bir
      // "yetkiniz kısıtlı — yöneticinize sorun" manşetinin altında soluk
      // gri. Kullanıcı ne olduğunu da ne yapacağını da okuyamıyordu, oysa
      // çözüm tamamen KENDİ elinde (çıkış → giriş). Kod arayüzün doğru
      // cümleyi ve doğru DÜĞMEYİ seçmesi için var; mesaj yalnız "teknik
      // ayrıntı" bloğunda kalır.
      wrapped.code = DV_SESSION_EXPIRED
      throw wrapped
    }
    throw err
  }
}

/** Ham yanıt (dosya kolonu, `$batch`): kimlik ve hata kodları `api` ile aynı, gövde çağıranın. */
async function raw(path, init = {}) {
  const token = dvViaApi() ? "" : await getToken()
  const res = await dvFetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/json",
      "OData-MaxVersion": "4.0",
      "OData-Version": "4.0",
      "Content-Type": "application/json; charset=utf-8",
      ...(init.headers || {}),
    },
  })
  if (!res.ok) {
    const text = await res.text().catch(() => "")
    const err = new Error(`Dataverse ${res.status}: ${text || res.statusText}`)
    // 401 burada da oturum sorunudur: belirteç alınabildi ama Dataverse
    // kabul etmedi (iptal, parola değişimi, kaldırılan onay). Çaresi yine
    // çıkış-giriş, yani kullanıcının kendi elinde.
    if (res.status === 401) err.code = DV_SESSION_EXPIRED
    else if (res.status === 403) err.code = DV_FORBIDDEN
    throw err
  }
  return res
}

async function api(path, init = {}) {
  const res = await raw(path, init)
  if (res.status === 204) return null
  return res.json()
}

// ---- row ↔ UI item mapping ----

function rowToAgent(r) {
  return {
    id: r.tyro_launcherappid,
    name: r.tyro_name ?? "",
    description: r.tyro_description ?? "",
    tenantId: r.tyro_tenantid ?? "",
    clientId: r.tyro_clientid ?? "",
    agentId: r.tyro_agentid ?? "",
    iconName: r.tyro_iconname ?? "",
    logo: null,
  }
}

function rowToApp(r) {
  return {
    id: r.tyro_launcherappid,
    name: r.tyro_name ?? "",
    description: r.tyro_description ?? "",
    url: r.tyro_url ?? "#",
    iconName: r.tyro_iconname ?? "",
    logo: null,
  }
}

// ---- public API ----

export async function fetchAllItems() {
  const select = [
    "tyro_launcherappid",
    "tyro_name",
    "tyro_type",
    "tyro_description",
    "tyro_url",
    "tyro_tenantid",
    "tyro_clientid",
    "tyro_agentid",
    "tyro_iconname",
    "tyro_sortorder",
    "tyro_isactive",
  ].join(",")
  const data = await api(
    `/${TABLE}?$select=${select}&$filter=tyro_isactive eq true&$orderby=tyro_sortorder`,
  )
  const rows = data.value || []
  return {
    agents: rows.filter((r) => r.tyro_type === TYPE_AGENT).map(rowToAgent),
    aiApps: rows.filter((r) => r.tyro_type === TYPE_AI_APP).map(rowToApp),
    businessApps: rows.filter((r) => r.tyro_type === TYPE_BUSINESS_APP).map(rowToApp),
  }
}

/**
 * Dataverse'e (tyro) genel istek — yetki tablosu (`src/access/securityClient.ts`) aynı belirteç ve
 * hata kodlarıyla konuşsun diye. Belirteç sessiz alınır; oturum düşmüşse `DV_SESSION_EXPIRED`.
 */
export const dvApi = api

/** Dataverse'e ham istek — dosya kolonu indirme/yükleme (`$value`, `application/octet-stream`). */
export const dvRaw = raw

/**
 * Dataverse'e toplu yazma (`$batch`). Her parça TEK changeset'tir, yani parça içinde ya hepsi
 * yazılır ya hiçbiri; Dataverse changeset başına 1000 işlem kabul ediyor. Bir changeset düşerse
 * yanıt yine 200 döner ve hata parçanın içindedir — o yüzden durum satırları tek tek okunur.
 *
 * @param {{ method: "POST" | "PATCH" | "DELETE", path: string, body?: object }[]} requests
 * @param {(done: number) => void} [onProgress]
 */
export async function dvBatch(requests, onProgress) {
  const PART = 1000
  const CRLF = "\r\n"
  for (let start = 0; start < requests.length; start += PART) {
    const chunk = requests.slice(start, start + PART)
    const batch = `batch_${crypto.randomUUID()}`
    const set = `changeset_${crypto.randomUUID()}`
    const parts = chunk.map((r, i) => [
      `--${set}`,
      "Content-Type: application/http",
      "Content-Transfer-Encoding: binary",
      `Content-ID: ${i + 1}`,
      "",
      `${r.method} ${API_BASE}${r.path} HTTP/1.1`,
      "Content-Type: application/json; charset=utf-8",
      "",
      r.body ? JSON.stringify(r.body) : "",
    ].join(CRLF))
    const body = [
      `--${batch}`,
      `Content-Type: multipart/mixed; boundary=${set}`,
      "",
      parts.join(CRLF),
      `--${set}--`,
      `--${batch}--`,
      "",
    ].join(CRLF)
    const res = await raw("/$batch", {
      method: "POST",
      headers: { "Content-Type": `multipart/mixed; boundary=${batch}` },
      body,
    })
    const text = await res.text()
    const failed = [...text.matchAll(/HTTP\/1\.1 (\d{3})/g)].find((m) => Number(m[1]) >= 400)
    if (failed) {
      const msg = text.match(/"message"\s*:\s*"([^"]+)"/)?.[1] ?? `HTTP ${failed[1]}`
      throw new Error(`Dataverse toplu yazma düştü (${start + 1}-${start + chunk.length}): ${msg}`)
    }
    onProgress?.(start + chunk.length)
  }
}
