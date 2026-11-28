import { safeExternalUrl } from "@/lib/utils"
import { SUB_APP_EVENT, subAppOf } from "@/features/subapps/subApps"

// Katalog kartının adresi uygulamanın kendisiyse (ör. tyroProject: `https://tyroai.github.io/rm`)
// yeni sekme değil, aynı sekmede uygulama içi geçiş. Üretim adresi geliştirmede de içeride açılır.
const SELF_HOSTS = ["tyroai.github.io"]

/** Uygulama içi yol (`/rm?view=genel`) ya da dış adreste null. */
export function internalAppPath(raw) {
  if (typeof window === "undefined") return null
  try {
    const u = new URL(String(raw ?? "").trim(), window.location.origin)
    const self = u.origin === window.location.origin || SELF_HOSTS.includes(u.hostname)
    return self && u.pathname !== "/" ? `${u.pathname}${u.search}${u.hash}` : null
  } catch {
    return null
  }
}

/**
 * Kartı açar. Demo: AI çözümleri (`/tyroforecast/` …) önce "bağlanılıyor" geçişini oynatır
 * (`SubAppConnect`), sonra açılır. Öteki iç yollar yönlendiriciyle, dış adresler yeni sekmede.
 */
export function openAppUrl(raw, navigate) {
  const path = internalAppPath(raw)
  const sub = path ? subAppOf(path) : null
  if (sub) {
    window.dispatchEvent(new CustomEvent(SUB_APP_EVENT, { detail: { ...sub, go: () => (sub.internal ? navigate(sub.path) : window.location.assign(sub.path)) } }))
    return
  }
  if (path) {
    navigate(path)
    return
  }
  const safe = safeExternalUrl(raw)
  if (safe !== "#") window.open(safe, "_blank", "noopener,noreferrer")
}
