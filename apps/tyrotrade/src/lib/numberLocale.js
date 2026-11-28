// Sayıların hangi dile göre biçimleneceği.
//
// Freight sayfalarındaki biçimlendiriciler (freight/lib/format.ts) ve
// AnimatedNumber, arayüz dilinden bağımsız olarak `tr-TR` kullanıyordu. Sayı
// ayıraçları için bu yalnızca bir tutarsızlıktı; KISALTMALAR için ise okunmaz
// bir sonuç veriyordu: `Intl` compact gösterimi Türkçede "231,2 B" (bin) ve
// "11,6 Mn" (milyon) yazıyor. İngilizce bir sayfada "231,2 B" okuyan biri bunu
// "billion" sanabilir — yani yanlış büyüklük.
//
// Modül düzeyinde bir değişken, çünkü biçimlendiriciler saf fonksiyon ve
// React ağacının dışından da (chart tick'leri, tooltip'ler) çağrılıyor;
// LocaleProvider dil değişince burayı günceller.

const DEFAULT = "tr-TR"

/**
 * Uygulama dili → `Intl` dil etiketi.
 *
 * Arapça bilinçli olarak İngilizceye düşer: `ar` etiketi Hint-Arap
 * rakamlarına (٢٣١) çevirir ve bu tablolar Latin rakam + `tabular-nums`
 * hizasına göre kurulu. Freight metinlerinin ru/ar'da İngilizceye düşmesiyle
 * de aynı çizgi.
 */
export function localeToIntl(locale) {
  switch (locale) {
    case "tr":
      return "tr-TR"
    case "en":
      return "en-US"
    case "ru":
      return "ru-RU"
    case "ar":
      return "en-US"
    default:
      return DEFAULT
  }
}

/**
 * Uygulama dili → tarih ADLARININ (ay, gün) `Intl` etiketi.
 *
 * Yukarıdaki `localeToIntl`ten TEK farkı Arapça. Orada `en-US`'e düşmenin
 * gerekçesi RAKAMLAR: `ar` etiketi tabloları Hint-Arap rakamlarına çevirir ve
 * bu tablolar Latin rakam + `tabular-nums` hizasına kurulu. Ay ADI için o
 * gerekçe YOK — bir ay adı hizayı bozmuyor, yalnızca yanlış dilde olabilir
 * (2026-09-21, istek üzerine: *"arapçada da arapça olsun"*).
 *
 * ⚠️ **`-u-nu-latn` AÇIKÇA YAZILIR.** Rakam sistemi CLDR sürümüne ve bölgeye
 * bağlı: ölçüldü (ICU 78) — düz `ar` bugün `latn` çözüyor ama `ar-EG` `arab`
 * çözüyor ("٢١ سبتمبر"). Etiketi açık yazmak sonucu ICU sürümünden bağımsız
 * kılar: ay ADI Arapça, gün ve yıl RAKAMI Latin.
 */
export function localeToDateNameIntl(locale) {
  return locale === "ar" ? "ar-u-nu-latn" : localeToIntl(locale)
}

const DEFAULT_APP = "tr"

let currentApp = DEFAULT_APP
let current = DEFAULT
let currentDateNames = localeToDateNameIntl(DEFAULT_APP)

/**
 * LocaleProvider çağırır. Adı SAYIYI söylüyor ama üç kaydı birden yazar —
 * ham dil, sayı etiketi, tarih-adı etiketi; hepsi aynı anda değişir ve ayrı
 * setter'lar onları ayrışabilir hâle getirirdi.
 */
export function setNumberLocale(locale) {
  currentApp = locale
  current = localeToIntl(locale)
  currentDateNames = localeToDateNameIntl(locale)
}

/** Biçimlendiricilerin okuduğu etiket. */
export function getNumberLocale() {
  return current
}

/** Ay ve gün ADLARININ etiketi — bkz. `localeToDateNameIntl`. */
export function getDateNameLocale() {
  return currentDateNames
}

/**
 * Kayıttaki HAM uygulama dili.
 *
 * ⚠️ **SAĞLAYICININ KAPISI BUNUNLA SORULMAK ZORUNDA — ÖLÇÜLMÜŞ TUZAK.**
 * `LocaleProvider` bir dönem `getNumberLocale() !== localeToIntl(locale)`
 * diye soruyordu; `en` ile `ar`ın İKİSİ de `en-US`e düştüğü için İngilizceden
 * Arapçaya geçişte kapı KAPALI kalıyor, `setNumberLocale` hiç çağrılmıyor ve
 * tarih-adı kaydı İngilizcede donuyordu. Ham dil karşılaştırması bu sınıftan
 * bir sapmayı yapısal olarak imkânsız kılar.
 */
export function getAppLocale() {
  return currentApp
}
