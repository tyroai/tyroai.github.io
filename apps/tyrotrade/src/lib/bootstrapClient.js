import { msalInstance } from "./msal"
import { tradeCall, TradeApiError } from "./tradeApi"
import { BOOT_CACHE_KEY, readBootCache, writeBootCache } from "./bootCache"

export { readBootCache }


let pending = null

const currentUpn = () => {
  const a = msalInstance.getActiveAccount() ?? msalInstance.getAllAccounts()[0]
  return String(a?.username ?? "").trim().toLowerCase()
}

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

export function clearBootstrap() {
  pending = null
  try {
    localStorage.removeItem(BOOT_CACHE_KEY)
  } catch {
  }
}
