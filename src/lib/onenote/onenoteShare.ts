import { textExcerpt } from "./onenoteHtml"


export const SHARE_COPY_MAX = 100_000

export interface SharePage {
  title: string
  crumb: string
  webUrl?: string | null
}

export const pageText = (html: unknown, max = SHARE_COPY_MAX) => textExcerpt(html, max, "\n")

export function shareTeamsUrl(page: SharePage): string | null {
  if (!page.webUrl) return null
  const q = new URLSearchParams({ href: page.webUrl, msgText: page.title, preview: "true" })
  return `https://teams.microsoft.com/share?${q.toString().replace(/\+/g, "%20")}`
}
