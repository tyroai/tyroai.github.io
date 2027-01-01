import { reportClientError } from "@/lib/clientErrors"
import { onSessionClear } from "@/lib/sessionCache"

/**
 * Oturum düştüğü için yapılamayan görevli isteğinin hata kaydı. O anda yazılamaz: kayıt da kimlik
 * belgesi ister. İlk hata sekmede bekler (yeniden girişte sayfa yenilense de), sıradaki başarılı
 * istekte yazılır. Kişisel veri yok: işlem, MSAL hata kodu, zaman.
 */
const KEY = "tyro-auth-failure"

export function rememberAuthFailure(op: string, reason: string): void {
  try {
    if (sessionStorage.getItem(KEY)) return
    sessionStorage.setItem(KEY, JSON.stringify({ op, reason, at: new Date().toISOString() }))
  } catch {
    // depo kapalı: kayıt yazılmaz
  }
}

export function flushAuthFailure(): void {
  try {
    const raw = sessionStorage.getItem(KEY)
    if (!raw) return
    sessionStorage.removeItem(KEY)
    const { op, reason, at } = JSON.parse(raw)
    reportClientError({ area: "selfservice", kind: "auth", op, message: reason, detail: at })
  } catch {
    // depo kapalı ya da bozuk kayıt
  }
}

onSessionClear(function clearAuthFailure() {
  try {
    sessionStorage.removeItem(KEY)
  } catch {
    // depo kapalı
  }
})
