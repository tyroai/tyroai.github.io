import { PAGES } from "./helpPages"

export const SHORTCUTS_ID = "help-shortcuts"
export const PAGES_ID = "help-pages"
export const SUPPORT_ID = "help-support"
export const pageDomId = (id) => `help-page-${id}`

export const ALL_FAQ = PAGES.flatMap((p) => p.faq.map((f) => f.n))

export const pageOfFaq = (n) => PAGES.find((p) => p.faq.some((f) => f.n === n))?.id ?? null

export const faqAnchor = (n) => `faq-q${n}`
export const faqDomId = (n) => `help-${faqAnchor(n)}`

export function faqFromHash(hash) {
  const m = /^#?faq-q(\d+)$/.exec(hash ?? "")
  if (!m) return null
  const n = Number(m[1])
  return ALL_FAQ.includes(n) ? n : null
}

export function urlWithQuery(href, query) {
  const url = new URL(href)
  const q = query.trim()
  if ((url.searchParams.get("q") ?? "") === q) return null
  if (q) {
    url.searchParams.set("q", q)
    url.hash = ""
  } else url.searchParams.delete("q")
  return `${url.pathname}${url.search}${url.hash}`
}

export function helpSpyIds({ pageIds, shortcuts }) {
  return [...pageIds.map(pageDomId), ...(shortcuts ? [SHORTCUTS_ID] : []), SUPPORT_ID]
}

const pathOf = (to) => to.split(/[?#]/)[0]
const ROUTE_OF_PATH = new Map(PAGES.filter((p) => p.routeId).map((p) => [pathOf(p.to), p.routeId]))
export const routeIdOf = (to) => ROUTE_OF_PATH.get(pathOf(to)) ?? null
