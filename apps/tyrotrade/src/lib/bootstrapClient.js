import { msalInstance } from "./msal"
import { tradeCall, TradeApiError } from "./tradeApi"
import { BOOT_CACHE_KEY, readBootCache, writeBootCache } from "./bootCache"

export { readBootCache }

/**
 * Açılış verisi (yetki satırı + Sabit Giderler tanımları) ara servisten TEK istekte, görevlinin
 * hesabıyla (`api/lib/bootstrap.js`). Yalnız canlıda; geliştirmede kapı Dataverse'e doğrudan okur.
 *
 * Son cevap tarayıcıda saklanır (`bootCache.js`, kişi başına): kapı onunla HEMEN açılır, güncel
 * veri arkadan yerine geçer (servis soğukken açılış saniyeler sürmesin). Bu yalnız arayüzü erken çizer;
 * veri istekleri sunucuda kişinin kendi yetkisiyle denetlenir. Çıkışta silinir.
 */

let pending = null

const currentUpn = () => {
  const a = msalInstance.getActiveAccount() ?? msalInstance.getAllAccounts()[0]
  return String(a?.username ?? "").trim().toLowerCase()
}

/** `{ row, definitions }`; kişi yetki tablosunda değilse `{ row: null, definitions: null }`. */
export function loadBootstrap(force = false) {
  if (force || !pending) {
    pending = tradeCall("bootstrap")
      .then((data) => {
        writeBootCache(currentUpn(), data)
        return data
      })
      .catch((err) => {
        pending = null
        if (err instanceof TradeApiError && err.status === 403 && err.code === "forbidden") {
          writeBootCache(currentUpn(), null)
          return { row: null, definitions: null }
        }
        throw err
      })
  }
  return pending
}

/** Çıkışta: bir sonraki oturum öncekinin satırını görmesin. */
export function clearBootstrap() {
  pending = null
  try {
    localStorage.removeItem(BOOT_CACHE_KEY)
  } catch {
    /* yok */
  }
}
