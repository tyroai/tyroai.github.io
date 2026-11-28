import { clampRange, currentMonthRange, toIsoDate } from "@/freight/lib/dataverse/fixedCosts";

/**
 * `?period=YYYY-AA` → o ayın TAMAMI. Tanınmayan değer varsayılana düşer.
 *
 * Bağlantıyı YAZAN taraf `lib/fixedCostsLink.js`; ikisi aynı sözleşmeyi
 * konuşmak zorunda. O dosya burayı çağıramaz — `clampRange` Sabit
 * Giderler'in veri katmanında ve uyarı postasının parçasına o katmanı
 * çekmek, `@/access` barrel'ında bir kez ölçülmüş paket tuzağının aynısı
 * olurdu (giriş paketi 489 → 504 KB gz). O yüzden desen İKİ yerde yazılı
 * ve ikisi de dar: `^\d{4}-\d{2}$`.
 *
 * ⚠️ `clampRange` ŞART: varsayılan üst sınırı BUGÜN, yani içinde
 * bulunulan ay istendiğinde `to` bugüne çekilir — sayfanın kendi
 * varsayılanıyla (`currentMonthRange`) birebir aynı sonuç. Olmasaydı
 * bağlantı, ayın kalan günlerini de kapsayan ve boş dönecek bir pencere
 * açardı.
 */
export function rangeFromPeriodParam(period: string | null | undefined): { from: string; to: string } {
  const m = /^(\d{4})-(\d{2})$/.exec(period ?? "");
  if (!m) return currentMonthRange();
  const y = Number(m[1]);
  const mo = Number(m[2]);
  if (mo < 1 || mo > 12) return currentMonthRange();
  // `new Date(y, mo, 0)` = o ayın SON günü (bir sonraki ayın "0."ı).
  return clampRange(toIsoDate(new Date(y, mo - 1, 1)), toIsoDate(new Date(y, mo, 0)));
}

/* ⚠️ **KENDİ DOSYASINDA, `FixedCostsPage.tsx` İÇİNDE DEĞİL.** Bir sayfa
   bileşeni dosyasından bileşen olmayan bir şey ihraç etmek React
   Refresh sınırını bozuyor ve dosya her düzenlemede tam yeniden yükleme
   yapıyor — bu depoda `pageLabels.js` ve `chartTokens.js` aynı sebeple
   ayrıldı. */
