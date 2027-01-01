import { textExcerpt } from "./onenoteHtml"


export const SHARE_MAIL_MAX = 6000
export const SHARE_COPY_MAX = 100_000

type T = (key: string, params?: Record<string, string | number>) => string

export interface SharePage {
  title: string
  crumb: string
  webUrl?: string | null
}

export const pageText = (html: unknown, max = SHARE_COPY_MAX) => textExcerpt(html, max, "\n")

export function shareBody(page: SharePage, html: unknown, t: T, max = SHARE_MAIL_MAX): string {
  const head = [page.crumb, page.webUrl ? t("onenote.share.linkLine", { url: page.webUrl }) : ""]
  return [head.filter(Boolean).join("\n"), pageText(html, max)].filter(Boolean).join("\n\n")
}

export function shareMailUrl(page: SharePage, html: unknown, t: T): string {
  const q = new URLSearchParams({ subject: page.title, body: shareBody(page, html, t) })
  return `https://outlook.office.com/mail/deeplink/compose?${q.toString().replace(/\+/g, "%20")}`
}

export const SHARE_WHATSAPP_MAX = 1500

export function shareWhatsAppUrl(page: SharePage, html: unknown, t: T): string {
  const text = [page.title, shareBody(page, html, t, SHARE_WHATSAPP_MAX)].filter(Boolean).join("\n\n")
  return `https://wa.me/?text=${encodeURIComponent(text)}`
}

export function shareTeamsUrl(page: SharePage): string | null {
  if (!page.webUrl) return null
  const q = new URLSearchParams({ href: page.webUrl, msgText: page.title, preview: "true" })
  return `https://teams.microsoft.com/share?${q.toString().replace(/\+/g, "%20")}`
}
