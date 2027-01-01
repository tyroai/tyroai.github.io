import { safeExternalUrl } from "@/lib/utils"
import { TYRO_APPS } from "@/tyro-brand/tyroApps"
import { openTyroApp } from "@/tyro-brand/tyroPassage"

// Katalog kartının adresi uygulamanın kendisiyse (ör. tyroTicket: `https://tyroai.github.io/tyro-ticket`)
// yeni sekme değil, aynı sekmede uygulama içi geçiş. Üretim adresi geliştirmede de içeride açılır.
const SELF_HOSTS = ["tyroai.github.io"]

/** Uygulama içi yol (`/tyro-ticket?tab=overview`) ya da dış adreste null. */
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
 * Kartı açar. Demo: tyro uygulamaları (`/tyroforecast/`, `/tyroproject/` …) tyro geçişiyle açılır
 * (ortak marka paketi `tyroPassage`). Ana uygulamanın içindeki sayfalar (`inside`) ve öteki iç yollar
 * yönlendiriciyle, dış adresler yeni sekmede.
 */
export function openAppUrl(raw, navigate) {
  const path = internalAppPath(raw)
  const app = path ? TYRO_APPS.find((a) => a.path !== "/" && path.startsWith(a.path.replace(/\/$/, ""))) : null
  if (app) {
    openTyroApp(app.id, app.inside ? { go: navigate } : undefined)
    return
  }
  if (path) {
    navigate(path)
    return
  }
  const safe = safeExternalUrl(raw)
  if (safe !== "#") window.open(safe, "_blank", "noopener,noreferrer")
}
