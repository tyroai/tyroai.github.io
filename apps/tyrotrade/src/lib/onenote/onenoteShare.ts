import { textExcerpt } from "./onenoteHtml"

/**
 * OneNote sayfasını PAYLAŞMANIN yolları (okuyucunun "Paylaş" menüsü) — yalnız iş kanalları:
 * Outlook'ta yeni posta (konu = sayfa adı, gövde = yol + bağlantı + notun metni), Teams'in
 * kendi "Teams'te paylaş" penceresi (kişi ya da kanal orada seçilir), bağlantıyı ve metni kopyala.
 * Bağlantı yalnız deftere erişimi olanda açılır; postanın gövdesindeki metin herkeste okunur.
 * Saf: testli (`tests/unit/onenoteShare.test.ts`).
 */

/** Posta gövdesinin üst sınırı (karakter): derin bağlantı adresi uzun metni taşıyamaz. */
export const SHARE_MAIL_MAX = 6000
/** "Metni kopyala"nın üst sınırı: panoya notun tamamı gider. */
export const SHARE_COPY_MAX = 100_000

type T = (key: string, params?: Record<string, string | number>) => string

export interface SharePage {
  title: string
  crumb: string
  webUrl?: string | null
}

/** Sayfanın düz metni, satır sonlarıyla. */
export const pageText = (html: unknown, max = SHARE_COPY_MAX) => textExcerpt(html, max, "\n")

/** Posta gövdesi: defter yolu, bağlantı, ardından notun metni (boş parçalar düşer). */
export function shareBody(page: SharePage, html: unknown, t: T, max = SHARE_MAIL_MAX): string {
  const head = [page.crumb, page.webUrl ? t("onenote.share.linkLine", { url: page.webUrl }) : ""]
  return [head.filter(Boolean).join("\n"), pageText(html, max)].filter(Boolean).join("\n\n")
}

/** Outlook web'de yeni posta: alıcı boş, konu ve gövde dolu. */
export function shareMailUrl(page: SharePage, html: unknown, t: T): string {
  const q = new URLSearchParams({ subject: page.title, body: shareBody(page, html, t) })
  return `https://outlook.office.com/mail/deeplink/compose?${q.toString().replace(/\+/g, "%20")}`
}

/** WhatsApp paylaşımı: adres uzunluğu sınırlı, bu yüzden notun metni kısa kesilir. */
export const SHARE_WHATSAPP_MAX = 1500

/** WhatsApp'ta gönder (`wa.me`): metin hazır, kişiyi WhatsApp'ta kişi seçer. */
export function shareWhatsAppUrl(page: SharePage, html: unknown, t: T): string {
  const text = [page.title, shareBody(page, html, t, SHARE_WHATSAPP_MAX)].filter(Boolean).join("\n\n")
  return `https://wa.me/?text=${encodeURIComponent(text)}`
}

/** Teams'in "Teams'te paylaş" penceresi: bağlantı önizlemeli, alıcıyı kişi seçer. */
export function shareTeamsUrl(page: SharePage): string | null {
  if (!page.webUrl) return null
  const q = new URLSearchParams({ href: page.webUrl, msgText: page.title, preview: "true" })
  return `https://teams.microsoft.com/share?${q.toString().replace(/\+/g, "%20")}`
}
