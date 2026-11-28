import { entriesSince, latestEntryId, visibleEntries } from "@/data/changelog"
import { isReturningBrowser, readSeenId, writeSeenId } from "@/lib/changelogSeen"

/* Kayıt içeriği TR + EN yazılır; RU/AR bilinçli olarak İngilizceye düşer —
   `promptCatalogue.js` ve freight anahtarlarındaki kararın aynısı. Bir
   içerik kataloğunu makineyle çevirmek, okuyanın güvenini metnin kendisinden
   önce kaybettirir. */
export function pick(field, locale) {
  if (!field) return ""
  return field[locale] ?? field.en ?? ""
}

/** Gün içi tür sırası: Yeni → İyileştirme → Düzeltme (tanınmayan tür sona düşer). */
export const KIND_ORDER = { feature: 0, improvement: 1, fix: 2 }

/** Tür adı: sayfada "Yeni özellik" (uzun), pencerede ve dar yerde "Yeni" (kısa). */
export function kindText(t, kind, long = false) {
  return t(long && kind === "feature" ? "whatsNew.kindLong.feature" : `whatsNew.kind.${kind}`)
}

/** Aranabilir metin: başlık + brief + MADDELER (ekranda görünen her metin aranabilir olmalı). */
export function entryText(entry, locale) {
  const points = (entry.points ?? []).map((pt) => pick(pt, locale)).join(" ")
  return `${pick(entry.title, locale)} ${pick(entry.body, locale)} ${points}`
}

/** Tarih uygulamanın her yerindeki biçimde: `dd.MM.yyyy` (CLAUDE.md kuralı). */
export function formatEntryDate(iso) {
  const [y, m, d] = String(iso).split("-")
  return y && m && d ? `${d}.${m}.${y}` : iso
}

/**
 * Arama katlaması — Güvenlik sayfasının `foldSearch`ünün aynısı.
 *
 * ⚠️ `foldTr` (Sabit Giderler) DEĞİL: o, vurgu İŞARETLEMESİ için 1:1
 * uzunluk sözü veriyor ve ö'yü ö bırakıyor. Burada aranan şey bir metin
 * arşivi: klavyesinde Türkçe olmayan ya da acelesi olan kullanıcı
 * "gorunum" yazar ve "görünüm"ü bulamazsa arama işe yaramaz.
 *
 * ⚠️ Kopya, import değil. `foldSearch` `securityModel.js`te ve o dosya
 * yalnız yöneticiye açılan bir sayfanın modeli; buraya import etmek, bu
 * sayfanın parçasına o kütüğü çekmek olurdu (CLAUDE.md'de ölçülmüş barrel
 * tuzağının küçük tekrarı). İkisi de üç satır ve ikisi de aynı FOLD
 * tablosunu yazıyor — ayrışırsa iki sayfada iki farklı arama davranışı
 * çıkar, o yüzden değiştiren ikisini birden değiştirir.
 */
export { foldSearch as fold } from "@/lib/foldSearch"

export {
  entriesSince,
  latestEntryId,
  visibleEntries,
  isReturningBrowser,
  readSeenId,
  writeSeenId,
}
