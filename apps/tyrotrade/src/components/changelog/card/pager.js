import { useState } from "react"

/**
 * Sayfalayıcı durumu — dört görünümün ortak kancası.
 *
 * ⚠️ Kayıt sayısı değişince (yetki, katalog) dizin bir EFEKTLE değil
 * OKUMA ANINDA sınırlanır: efekt içinde `setState` `react-hooks/
 * set-state-in-effect` kuralına takılıyor ve zaten gerekmiyor — ham dizin
 * durur, güvenli dizin türetilir. Uçlarda sarar.
 *
 * Ayrı `.js` dosyasında: bileşen dosyasından kanca/işlev ihraç etmek fast
 * refresh'i bozuyor (`react-refresh/only-export-components`).
 */
export function useCardPager(count) {
  const [raw, setRaw] = useState(0)
  const index = count === 0 ? 0 : Math.min(raw, count - 1)
  const setIndex = (i) => setRaw(count === 0 ? 0 : Math.max(0, Math.min(i, count - 1)))
  const next = () => setRaw(count === 0 ? 0 : (index + 1) % count)
  const prev = () => setRaw(count === 0 ? 0 : (index - 1 + count) % count)
  return { index, setIndex, next, prev }
}

/** "01 / 03" — iki haneli, `tabular-nums` ile basılır. Sözlük gerektirmez. */
export function counterText(index, count) {
  const pad = (n) => String(n).padStart(2, "0")
  return `${pad(index + 1)} / ${pad(count)}`
}

/**
 * Kartlardaki KISA tarih: `11 EYL` / `11 SEP` (2026-09-11, istek üzerine:
 * "tarih 11 EYL tarzı yaz, ingilizce 11 SEP olabilir").
 *
 * ⚠️ **UYGULAMANIN TEK TARİH DÜZENİNDEN BİLİNÇLİ SAPMA.** CLAUDE.md'nin
 * sözleşmesi her dilde `dd.MM.yyyy` ve gerekçesi "operatörler tek bir tarih
 * düzeni okuyor". Buradaki sapma o gerekçeyi ÇİĞNEMEZ, çünkü ay ADIYLA
 * yazılıyor: `04/25` ile `25/04` belirsizliği ancak iki SAYI yan yanayken
 * doğar. 224px'lik bir kartta dört haneli yıl başlığın payını yiyordu.
 * Kapsam DÖRT KART; sayfa, pencere ve tablolar `formatEntryDate` /
 * `formatDate` ile tam tarihi yazmaya devam eder.
 *
 * ⚠️ **GÜN HER DİLDE ÖNCE.** `Intl` İngilizcede "Sep 11" üretir; parçalar
 * `formatToParts` ile alınıp sıra ELLE kurulur, yoksa aynı kart iki dilde
 * iki farklı sırada okunurdu.
 *
 * ⚠️ **ARAPÇA `en`e DÜŞER.** `ar` etiketi Hint-Arap rakamları üretiyor ve
 * kart `tabular-nums` hizasına kurulu — `numberLocale.js`teki kararın
 * aynısı.
 *
 * ⚠️ **BÜYÜK HARF `toLocaleUpperCase(locale)`.** Türkçe'de `i → İ` ve
 * bunu CSS `text-transform`a bırakmak "MAYıS" üretirdi.
 */
const MONTH_FMT = new Map()

function monthFormatter(locale) {
  const tag = locale === "ar" ? "en" : locale || "tr"
  if (!MONTH_FMT.has(tag)) {
    MONTH_FMT.set(tag, new Intl.DateTimeFormat(tag, { day: "numeric", month: "short" }))
  }
  return MONTH_FMT.get(tag)
}

export function formatCardDate(iso, locale) {
  const [y, m, d] = String(iso).split("-").map(Number)
  if (!y || !m || !d) return iso
  const parts = monthFormatter(locale).formatToParts(new Date(y, m - 1, d))
  const day = parts.find((p) => p.type === "day")?.value ?? String(d)
  const month = parts.find((p) => p.type === "month")?.value ?? ""
  const tag = locale === "ar" ? "en" : locale || "tr"
  return `${day} ${month.toLocaleUpperCase(tag)}`
}
