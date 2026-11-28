/**
 * Arama katlaması — Türkçe yazan ile Türkçe yazmayanı aynı sonuca götürür.
 *
 * "ozgur" yazan Özgür Özcan'ı, "gorunum" yazan "görünüm"ü, "pinar" yazan
 * "Ayşe"ı bulmalı. JS'in düz `toLowerCase()`ü bunu YAPMAZ ve sessizce
 * ters tarafa da çalışır: noktasız `I` varsayılan yerelde noktalı `i`ye
 * iner, yani "PINAR" yazan da "Ayşe"ı bulamaz (ölçüldü).
 *
 * ⚠️ **TEK KARAKTERLİK EŞLEME, UZUNLUK KORUNUR.** `normalize("NFD")`
 * KULLANILMAZ: bileşik karakterleri ayırıp uzunluğu değiştirir ve bu
 * fonksiyonu bir gün vurgu işaretlemesinde (`<mark>`) kullanan biri
 * sessizce kaymış aralıklar elde eder.
 *
 * ⚠️ **DÖRT KOPYASI VARDI, TEK TANIM OLDU.** `securityModel.js` ·
 * `changelog/entryText.js` · `HelpPage.jsx` aynı FOLD tablosunu ayrı ayrı
 * yazıyordu ve üçünün de yorumu "ayrışırsa iki sayfada iki farklı arama
 * davranışı çıkar" diyordu. Kopyaların gerekçesi PAKET SINIRIYDI (bir
 * sayfanın modelini ötekinin parçasına çekmemek); bu dosyanın HİÇ
 * bağımlılığı yok ve altı satır, yani o gerekçe burada geçersiz.
 *
 * ⚠️ `src/freight/` altındaki iki `foldTr` bu birleşmenin DIŞINDA kaldı:
 * orası ayrı bir namespace ve biri veri katmanında (`fixedCosts.ts`, ERP'nin
 * kategori adlarını katlıyor). Onları taşımak ayrı bir tur.
 */
const FOLD = { ı: "i", ğ: "g", ü: "u", ş: "s", ö: "o", ç: "c", â: "a", î: "i", û: "u" }

export function foldSearch(s) {
  return String(s ?? "")
    .toLocaleLowerCase("tr")
    .replace(/[ığüşöçâîû]/g, (ch) => FOLD[ch])
    .trim()
}
