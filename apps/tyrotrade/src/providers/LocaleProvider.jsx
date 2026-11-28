import { createContext, useCallback, useEffect, useMemo, useState } from "react"
import { FALLBACK, getDictionary, loadDictionary } from "@/data/dictionaries"
import { useLocation } from "react-router-dom"
import { OTHER_SCOPES, appScopeFor, initialScope, readPref, savePref } from "@/lib/appScope"
import { getAppLocale, setNumberLocale } from "@/lib/numberLocale"

// Locales available in the picker. Order = display order in UI. toggle()
// cycles through this list in order — most callsites should call
// setLocale(id) through a dropdown so the user picks their actual language.
export const LOCALES = ["tr", "en", "ru", "ar"]
// Layout stays LTR for every locale (sidebar on the left, header tools on
// the right). Arabic text reads naturally right-to-left INSIDE its own
// containers via the browser's bidi algorithm — no `dir="rtl"` needed
// globally. Per user request: "arapçada sidebar filan yeri değiştirme
// sadece yazıları değiştir çeviri yap".
const DEFAULT = "en"

export const LocaleContext = createContext(null)

const validLocale = (v) => (LOCALES.includes(v) ? v : null)
const readSaved = (scope) => validLocale(readPref("locale", scope))

const readChoices = () => Object.fromEntries(OTHER_SCOPES.map((scope) => [scope, readSaved(scope)]))

/**
 * Dil her uygulamada ayrı: Trade'in seçimi `tyrotrade-locale`, ötekilerinki
 * `tyrotrade-<uygulama>-locale` (`lib/appScope`). Öbür uygulamada hiç seçim yapılmadıysa Trade'inkini
 * izler; seçildiği andan sonra bağımsızdır.
 */
export function readInitialLocale() {
  if (typeof window === "undefined") return DEFAULT
  const trade = readSaved("trade") ?? DEFAULT
  const scope = initialScope()
  return scope === "trade" ? trade : (readSaved(scope) ?? trade)
}

/** İlk boyamadan önce inmesi gereken diller: her uygulamanın dili (uygulama arası geçişte sıçrama olmasın). */
export function readInitialLocales() {
  const trade = readSaved("trade") ?? DEFAULT
  return [...new Set([readInitialLocale(), trade, ...OTHER_SCOPES.map((scope) => readSaved(scope) ?? trade)])]
}

// Sayı biçimlendiricileri React ağacının DIŞINDAN da çağrılıyor (grafik
// tick'leri, tooltip formatter'ları), o yüzden dil bir modül kaydında durur.
// İlk değer daha React mount edilmeden yazılır ki ilk boyama doğru dille
// çizilsin.
setNumberLocale(readInitialLocale())

export function LocaleProvider({ children }) {
  const scope = appScopeFor(useLocation().pathname)
  const [tradeLocale, setTradeLocale] = useState(() => readSaved("trade") ?? DEFAULT)
  const [choices, setChoices] = useState(readChoices)
  const locale = scope === "trade" ? tradeLocale : (choices[scope] ?? tradeLocale)

  // ⚠️ Bu satır EFFECT'E TAŞINMAMALI. Effect, onu kullanan boyamadan SONRA
  // çalışır: dil değişince çocuklar önce render olur, biçimlendiriciler hâlâ
  // eski dili okur, sonra effect yeni dili yazar ama yeniden render'ı
  // tetikleyecek bir şey kalmaz — ekran sert yenilemeye kadar eski dilde
  // kalır. (Bir kez böyle yazıldı ve tam olarak bu oldu.) Yazma idempotent
  // ve yalnızca değişimde yapılıyor.
  //
  // ⚠️ **KARŞILAŞTIRMA HAM DİLLE — TÜRETİLMİŞ ETİKETLE DEĞİL.** Bir dönem
  // `getNumberLocale() !== localeToIntl(locale)` yazıyordu ve `en` ile `ar`ın
  // İKİSİ de `en-US`e düştüğü için İngilizce↔Arapça geçişinde kapı kapalı
  // kalıyordu: kayıt hiç yazılmıyor, tarih adları eski dilde donuyordu.
  if (getAppLocale() !== locale) setNumberLocale(locale)

  // Yalnız Trade'in değeri her açılışta yazılır; ötekilerinki kişi o uygulamadayken seçince.
  useEffect(() => {
    savePref("locale", "trade", tradeLocale)
  }, [tradeLocale])

  useEffect(() => {
    document.documentElement.setAttribute("lang", locale)
    // dir always ltr — chrome layout (sidebar, header) stays in place across
    // all locales; Arabic text bidi-renders naturally inside its containers.
    document.documentElement.setAttribute("dir", "ltr")
    // Sekme başlığı da dili izler: `index.html`'deki başlık yalnızca ilk
    // boyamaya kadar geçerli statik bir metin ve İngilizce arayüzde Türkçe
    // bir sekme adı kalıyordu. Marka adı çevrilmez, slogan çevrilir.
    const tagline = (getDictionary(locale) ?? FALLBACK)["app.tagline"] ?? FALLBACK["app.tagline"]
    document.title = `tyro Trade - ${tagline}`
  }, [locale])

  /**
   * t(key, fallbackOrVars?, vars?)
   *
   * Falls through to ENGLISH before giving up, so a key that only exists in
   * en/tr renders readable text under ru/ar instead of the raw key string
   * (the freight pages add several hundred keys and the ru/ar files trail).
   *
   * `vars` interpolates {name} placeholders — the ported freight strings use
   * them heavily, and doing it here keeps `.replace()` chains out of the call
   * sites.
   */
  const t = useCallback(
    (key, fallbackOrVars, maybeVars) => {
      const varsGiven = typeof fallbackOrVars === "object" && fallbackOrVars !== null
      const fallback = varsGiven ? undefined : fallbackOrVars
      const vars = varsGiven ? fallbackOrVars : maybeVars

      const dict = getDictionary(locale) ?? FALLBACK
      const value = dict[key] ?? FALLBACK[key] ?? fallback ?? key
      if (!vars) return value
      return String(value).replace(/\{(\w+)\}/g, (m, name) =>
        vars[name] != null ? String(vars[name]) : m,
      )
    },
    [locale],
  )

  /**
   * ⚠️ DİL SÖZLÜK İNDİKTEN SONRA DEĞİŞİR.
   *
   * Önce durumu yazıp sonra yüklemek, seçimle sözlük arasında bir kare
   * bırakır ve ekran o karede İngilizceye düşerdi — kullanıcının gördüğü
   * şey "Türkçe'ye bastım, bir an İngilizce oldu" olurdu. Yükleme
   * genellikle ağ turu bile değil (parça önbellekte); düşerse `en` döner ve
   * seçim yine uygulanır.
   */
  const setLocale = useCallback(
    async (next) => {
      const target = LOCALES.includes(next) ? next : DEFAULT
      await loadDictionary(target)
      if (scope === "trade") {
        setTradeLocale(target)
      } else {
        setChoices((prev) => ({ ...prev, [scope]: target }))
        savePref("locale", scope, target)
      }
    },
    [scope],
  )

  // Cycle through LOCALES in order. Kept for backward compat with the
  // single-tap header toggle pattern.
  const toggle = useCallback(
    () => setLocale(LOCALES[(LOCALES.indexOf(locale) + 1) % LOCALES.length]),
    [locale, setLocale],
  )

  const value = useMemo(
    () => ({ locale, setLocale, toggle, t }),
    [locale, setLocale, toggle, t],
  )

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>
}
