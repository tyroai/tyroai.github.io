import { PAGES } from "./helpPages"

/** Sayfadaki kısayollar bölümünün çapası. */
export const SHORTCUTS_ID = "help-shortcuts"
// Bölüm kimlikleri: masaüstündeki sol menü bunlara iner, bölüm izleyici bunları izler.
export const PAGES_ID = "help-pages"
export const SUPPORT_ID = "help-support"
/** Sayfa bloğunun kimliği; sol menü satırı da buna iner. */
export const pageDomId = (id) => `help-page-${id}`

/** Sorular, sayfa sırasıyla; numara sözlük anahtarı (`help.faq.qN`) ve derin bağlantı (`#faq-qN`). */
export const ALL_FAQ = PAGES.flatMap((p) => p.faq.map((f) => f.n))

/** Sorunun bulunduğu sayfa; bilinmeyen numara → null. */
export const pageOfFaq = (n) => PAGES.find((p) => p.faq.some((f) => f.n === n))?.id ?? null

export const faqAnchor = (n) => `faq-q${n}`
// DOM kimliği çapadan FARKLI: aynı olsa tarayıcının kendi çapa kaydırması düzenin
// `overflow-hidden` kabını da kaydırıyor; kaydırmayı sayfa kendisi yapar.
export const faqDomId = (n) => `help-${faqAnchor(n)}`

/** `#faq-q4` → 4; geçersiz ya da başka çapa → null. */
export function faqFromHash(hash) {
  const m = /^#?faq-q(\d+)$/.exec(hash ?? "")
  if (!m) return null
  const n = Number(m[1])
  return ALL_FAQ.includes(n) ? n : null
}

/**
 * Sorgunun adresteki hâli (`?q=`; diğer parametreler kalır). Sorgu varken çapa düşer: Geri'yle
 * dönülünce `#faq-qN` aramayı silmesin. Adres zaten aynıysa null (gereksiz replaceState yok).
 */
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

/** Bölüm kimlikleri, menüden ve bölüm izleyiciden sıra sırasıyla. */
export function helpSpyIds({ pageIds, shortcuts }) {
  return [...pageIds.map(pageDomId), ...(shortcuts ? [SHORTCUTS_ID] : []), SUPPORT_ID]
}

const pathOf = (to) => to.split(/[?#]/)[0]
/** Adres → yetki kapısındaki rota kimliği; kapısız adres (Profilim) null. */
const ROUTE_OF_PATH = new Map(PAGES.filter((p) => p.routeId).map((p) => [pathOf(p.to), p.routeId]))
export const routeIdOf = (to) => ROUTE_OF_PATH.get(pathOf(to)) ?? null
