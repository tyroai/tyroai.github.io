import { getDateNameLocale } from "@/lib/numberLocale";

/**
 * Ay ADLARININ dili.
 *
 * ⚠️ **AY ADI, `formatDate`in İSTİSNASININ İÇİNDE DEĞİL.** `format.ts`in
 * `formatDate`i her dilde `dd.MM.yyyy` basar ve bunun gerekçesi yazılı:
 * operatörler tek bir tarih düzeni okusun, `04/25` ile `25/04` ayrımı
 * belirsiz kalmasın. O gerekçe SAYISAL düzene ait — bir ay ADI belirsiz
 * değildir, yalnızca yanlış dilde olabilir. İngilizce arayüzde "Tem-26"
 * okuyan biri onu hiçbir aya bağlayamıyor (sahada bildirildi, 2026-09-21).
 *
 * ⚠️ **ETİKET LEHÇESİ TEK YERDE.** "Tem-26" biçimi iki P&L tablosunda
 * (canlı ve Power BI Version) birebir kopyaydı; `powerbiPLTable`ın kendi
 * yorumu bile "same label dialect as the live table" diyordu. Aynı ekranda
 * iki tablo yan yana duruyor, ayrışmaları okunamaz bir sonuç verirdi.
 *
 * ⚠️ **BİÇİMLENDİRİCİ MODÜL DÜZEYİNDE KURULAMAZ.** Eski hâlleri
 * `const MONTH_FMT = new Intl.DateTimeFormat("tr-TR", …)` idi: import anında
 * kuruluyor, yani dil değişse de aynı kalıyordu. Dil ÇAĞRI ANINDA okunur;
 * biçimlendirici dil başına bir kez kurulup saklanır.
 * Çağıranın memo bağımlılıklarında dili taşıması da şart — yoksa etiket
 * bir sonraki yeniden çizime kadar eski dilde kalır.
 *
 * ⚠️ **ARAPÇA AY ADI ARAPÇADIR** (2026-09-21, istek üzerine). Dil
 * `getNumberLocale()`ten DEĞİL `getDateNameLocale()`ten okunur: birincisi
 * Arapçayı `en-US`e düşürür ve gerekçesi RAKAMLAR (Hint-Arap rakamları
 * `tabular-nums` hizasını bozar), o gerekçe ay ADI için geçerli değil.
 * İkincisi `ar-u-nu-latn` verir — ay adı Arapça, rakam Latin.
 */
const FORMATTERS = new Map<string, Intl.DateTimeFormat>();

function shortMonthFormatter(): Intl.DateTimeFormat {
  const locale = getDateNameLocale();
  let fmt = FORMATTERS.get(locale);
  if (!fmt) {
    fmt = new Intl.DateTimeFormat(locale, { month: "short" });
    FORMATTERS.set(locale, fmt);
  }
  return fmt;
}

/** "Tem" / "Jul" — arayüz diline göre kısa ay adı. */
export function shortMonth(d: Date): string {
  return shortMonthFormatter().format(d);
}

/** "Tem-26" / "Jul-26" — iki P&L tablosunun ortak ay etiketi. */
export function fyMonthLabel(d: Date): string {
  return `${shortMonth(d)}-${String(d.getFullYear()).slice(-2)}`;
}

/** `"2026-07"` → "Tem-26" / "Jul-26". */
export function fyMonthLabelFromKey(monthKey: string): string {
  const [y, m] = monthKey.split("-").map(Number);
  return fyMonthLabel(new Date(y, m - 1, 1));
}
