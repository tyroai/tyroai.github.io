/**
 * Eşleştirme anahtarlarının boşluk normalizasyonu.
 *
 * Bütçe ve gerçekleşen, İKİ AYRI F&O entity'sindeki serbest metinlerin
 * birebir eşitliğiyle birleşiyor: sondaki bir boşluk ya da çift boşluk
 * satırı sessizce ikiye böler ve FARK'ı yanlış gösterir.
 *
 * `toUpperCase()` UYGULANMAZ: Türkçe'de i→İ dönüşümü değerleri bozar
 * ("İSTANBUL" ≠ "ISTANBUL") ve ERP zaten büyük harfle yazıyor.
 *
 * Kendi dosyasında duruyor ki saf seçici (`selectors/fixedCostsPnl.ts`)
 * bunu kullanmak için Dataverse istemcisini içeri çekmek zorunda kalmasın.
 */
export function normKey(s: string): string {
  return s.trim().replace(/\s+/g, " ");
}
