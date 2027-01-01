import { errorCause } from "@/lib/errorCause"

// Copilot Studio ajanının erişim reddi: istemci "status 403" iletisiyle ya da yetki sözcüğüyle
// düşer. 401 burada değil: o oturumun yenilenmesi (yeniden giriş), erişim değil.
const DENIED =
  /HTTP 403|\b(?:forbidden|access ?denied|not ?authori[sz]ed|unauthori[sz]ed access)\b/i

/**
 * Arka plan ajanı (not okuyucu, fiş okuyucu) bu kişiye kapalı mı. Ajanın paylaşımı Copilot
 * Studio'da "Everyone in organization" değilse kişinin isteği reddedilir; yeniden denemek çözmez,
 * ekran "hesabına açık değil" der (`docs/integrations/tyro-note-reader.md` › Erişim).
 */
export function isAgentAccessDenied(error: unknown): boolean {
  return DENIED.test(errorCause("copilot", error))
}
