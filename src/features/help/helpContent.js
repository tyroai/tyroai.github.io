import { PAGES } from "./helpPages"

export const SHORTCUTS_ID = "help-shortcuts"
export const PAGES_ID = "help-pages"
export const SUPPORT_ID = "help-support"
export const TOURS_ID = "help-tours"
export const LIST_ROW =
  "flex min-h-12 items-center gap-3 px-4 py-3 outline-none transition first:rounded-t-2xl last:rounded-b-2xl hover:bg-background/70 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand/40 dark:hover:bg-white/[0.04] pointer-coarse:min-h-14"
export const pageDomId = (id) => `help-page-${id}`

export const SUPPORT_PEOPLE = [
  { address: "omer.gumus@tyrotech.example", name: "Ömer Gümüş" },
  { address: "ayse.demir@tyrotech.example", name: "Ayşe Demir" },
]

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

export const POPULAR = [1, 2, 3, 4, 5]

export function helpSpyIds({ pageIds, shortcuts }) {
  return [...pageIds.map(pageDomId), TOURS_ID, ...(shortcuts ? [SHORTCUTS_ID] : []), SUPPORT_ID]
}

export const pageVisible = (page, { canOpen, isAppAdmin }) =>
  (!page.to || canOpen(page.to)) && (page.gate !== "appAdmin" || isAppAdmin)

export const OFFSCREEN_STYLE = { contentVisibility: "auto", containIntrinsicSize: "auto 24rem" }
