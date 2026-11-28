import { safeExternalUrl } from "@/lib/utils"
import { TYRO_APPS } from "@/tyro-brand/tyroApps"
import { openTyroApp } from "@/tyro-brand/tyroConnect"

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
 * Kartı açar. Demo: tyro uygulamaları (`/tyroforecast/`, `/rm` …) tyro geçiş ekranıyla açılır
 * (ortak marka paketi `tyroConnect`). Öteki iç yollar yönlendiriciyle, dış adresler yeni sekmede.
 */
export function openAppUrl(raw, navigate) {
  const path = internalAppPath(raw)
  const app = path ? TYRO_APPS.find((a) => a.path !== "/" && path.startsWith(a.path.replace(/\/$/, ""))) : null
  if (app) {
    openTyroApp(app.id, app.path.startsWith("/tyro") ? undefined : { go: navigate })
    return
  }
  if (path) {
    navigate(path)
    return
  }
  const safe = safeExternalUrl(raw)
  if (safe !== "#") window.open(safe, "_blank", "noopener,noreferrer")
}
