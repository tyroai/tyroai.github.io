/**
 * Gider kategorilerinin EKRAN ADLARI.
 *
 * ERP'deki değerler elle girilmiş ve öyle kalmış: "SEYEHAT GİDERİ" (yazım
 * hatalı), "TEMSİL VE AĞIRLAMA G" (kesik), tümü büyük harf ve karışık
 * Türkçe. Rapor bunları olduğu gibi basıyordu. Kullanıcının kararı
 * (2026-08-28): arayüzde HER ZAMAN sağdaki İngilizce ad görünsün.
 *
 * ⚠️ BU YALNIZCA BİR ETİKETTİR. Ham değer verinin kendisidir ve şu üç yerde
 * DEĞİŞMEDEN kalır:
 *
 *   • Dataverse sorgusunun kapsamı (`EXPENSE_CATEGORIES`) — sunucuya giden
 *     süzgeç ERP'nin yazımını kullanmak zorunda.
 *   • P&L'in eşleştirme anahtarı (`costCenter|category|monthKey`) — bütçe ve
 *     gerçekleşen iki tarafta da ham değeri taşıyor; birini etikete
 *     çevirmek eşleşmeyi kırar ve farkı yanlış gösterir.
 *   • Kategori kataloğu (`EXPENSE_ACCOUNTS`) — hesap→kategori eşlemesi
 *     ARBUTUS'tan geldiği gibi durur.
 *
 * Etiketlenmemiş bir kategori HAM HÂLİYLE basılır. Boş dönmek ya da
 * gizlemek, hesap planına yeni bir kategori eklendiğinde onu ekrandan
 * sessizce silerdi.
 *
 * Dile göre DEĞİŞMEZ: dört ad İngilizce, Türkçe arayüzde de öyle. İstek
 * buydu ve tek bir ad kümesi, iki dilde konuşan bir ekipte aynı kalemi
 * aynı kelimeyle anmayı sağlıyor.
 */

/**
 * Ham değeri karşılaştırılabilir hâle getirir.
 *
 * Katlama `columns.ts`teki `foldTr` ile AYNI kural: Türkçe küçültme + ı→i.
 * Düz `toLowerCase()` İ'yi bozar, düz `toUpperCase()` ise "DANISMANLIK"
 * (noktasız I) ile "DANİSMANLIK"ı ayrı sayar — ERP verisi bu iki yazımı da
 * üretebiliyor. Boşluk normalizasyonu da burada: aynı kategori sahada
 * fazladan boşlukla gelebiliyor.
 */
function norm(raw: string): string {
  return raw.trim().replace(/\s+/g, " ").toLocaleLowerCase("tr").replace(/ı/g, "i");
}

const LABELS = new Map<string, string>([
  [norm("DANISMANLIK/MÜŞAVİR"), "Consultancy"],
  [norm("SEYEHAT GİDERİ"), "Travel"],
  [norm("TANITIM VE PAZARLAMA"), "Marketing"],
  [norm("TEMSİL VE AĞIRLAMA G"), "Hosting"],
]);

/** Ekranda basılacak ad. Eşleşme yoksa ham değer geri döner. */
export function categoryLabel(raw: string | undefined | null): string {
  const value = String(raw ?? "").trim();
  if (!value) return "";
  return LABELS.get(norm(value)) ?? value;
}

/**
 * Etiketin ARKASINDAKİ ham ad — yalnızca gösterilecek bir şey varsa.
 *
 * Kategorinin üstüne gelince ERP'deki asıl yazımı gösteriyoruz: rapor bir
 * gün D365 ile karşılaştırılacak ve o karşılaştırmayı yapan kişinin ham
 * değeri görmesi gerekir. Etiketlenmemiş kategoride ham = görünen, o yüzden
 * balon da yok.
 */
export function categoryOriginal(raw: string | undefined | null): string | undefined {
  const value = String(raw ?? "").trim();
  if (!value) return undefined;
  const label = LABELS.get(norm(value));
  return label && label !== value ? value : undefined;
}
