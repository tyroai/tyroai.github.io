import { strings as en } from "./strings.en"

/**
 * SÖZLÜK KAYDI — İngilizce paketle gelir, ötekiler istendiğinde iner.
 *
 * Dört sözlük giriş paketinde ~97 KB gz tutuyordu ve bunun üçü kullanıcının
 * SEÇMEDİĞİ dillerdi. CLAUDE.md bu bölmeyi "bir sonraki özellik sınırı
 * zorlarsa doğru hamle" diye kaydetmişti; 2026-09-08'de paylaş düğmesi
 * sınırı aşınca yapıldı.
 *
 * ⚠️ İNGİLİZCE HER ZAMAN PAKETTE. İki işi birden görüyor: varsayılan dil ve
 * `t()`nin evrensel yedeği — bir anahtar yalnız en/tr'de varsa ru/ar
 * kullanıcısı ham anahtar yerine okunabilir metin görüyor (freight sayfaları
 * birkaç yüz anahtar ekledi ve ru/ar geride). Onu da tembelleştirmek o
 * yedeği asenkron yapardı.
 *
 * ⚠️ SEÇİLİ DİL MOUNT'TAN ÖNCE YÜKLENİR (`main.jsx`). Yüklenmeden mount
 * edilse Türkçe kullanıcı ilk boyamada İngilizce görür, sonra ekran
 * dönerdi — kazanılan kilobaytların bedeli her açılışta bir dil sıçraması
 * olurdu.
 */
const LOADERS = {
  tr: () => import("./strings.tr"),
  ru: () => import("./strings.ru"),
  ar: () => import("./strings.ar"),
}

const loaded = { en }
const parts = {}

/**
 * Tembel metin bölümü (`strings.<ad>.js`, yalnız `lib/i18n/<ad>` içe aktarılınca): dil sözlüğüne
 * eklenir; o dil henüz inmediyse inince eklenir. Ana paketteki İngilizce şişmesin diye büyük ve
 * yalnız tembel ekranlarda kullanılan bölümler (OneNote) böyle gelir.
 */
export function addLocalePart(locale, part) {
  ;(parts[locale] ??= []).push(part)
  if (loaded[locale]) Object.assign(loaded[locale], part)
}

/** Yedek sözlük — her zaman elde, hiç beklemez. */
export const FALLBACK = en

/** Yüklüyse sözlüğü döner, değilse `null`. Senkron; render'dan çağrılabilir. */
export function getDictionary(locale) {
  return loaded[locale] ?? null
}

/**
 * Sözlüğü indirir (zaten yüklüyse ağ turu yok).
 *
 * ⚠️ Düşerse İngilizceye döner ve HATA FIRLATMAZ: bir dil dosyasının
 * inememesi uygulamayı açılmaz yapmamalı — ekranda İngilizce metin,
 * boş ekrandan iyidir.
 */
export async function loadDictionary(locale) {
  if (loaded[locale]) return loaded[locale]
  const load = LOADERS[locale]
  if (!load) return en
  try {
    const mod = await load()
    loaded[locale] = mod.strings
    for (const part of parts[locale] ?? []) Object.assign(mod.strings, part)
    return mod.strings
  } catch {
    return en
  }
}
