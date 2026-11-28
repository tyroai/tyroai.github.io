/**
 * Sabit Giderler tablosunun kolonları ve kullanıcının kolon sırası tercihi.
 *
 * Sıra iki yerde birden kullanılıyor (tablo ve Excel çıktısı), o yüzden tek
 * kaynaktan gelir: kolonlar burada tanımlı, sıralama tercihi burada okunur.
 * Excel'i tabloya bağlamayan eski hâlde kolonlar sürüklenince çıktı eski
 * sırada kalıyordu.
 */
import type { FixedCostRow } from "@/freight/lib/dataverse/fixedCosts";

/**
 * Türkçe katlama — aramanın ve vurgu işaretlemenin ortak gerçeği.
 *
 * ASLA düz `toLowerCase()` kullanma: locale'siz küçültme İ'yi "i" + U+0307
 * yapar (uzunluk değişir, vurgu ofsetleri kayar) ve I→i dönüşümü Türkçe
 * ı'yı kaçırır. `toLocaleLowerCase("tr")` İ→i, I→ı verir; ERP verisi
 * çoğunlukla BÜYÜK geldiği için "ISTANBUL" tr-küçültmede "ıstanbul" olur ve
 * "istanbul" yazan kullanıcıyı kaçırırdı — ı→i katlaması ikisini birleştirir.
 * Her iki dönüşüm de 1:1 uzunluk korur; vurgu işaretleme buna güvenir.
 */
export function foldTr(s: string): string {
  return s.toLocaleLowerCase("tr").replace(/ı/g, "i");
}

export type FixedCostField = keyof FixedCostRow;

export interface FixedCostColumn {
  field: FixedCostField;
  labelKey: string;
  align?: "right";
  /** Uzun serbest metin — geniş kolon. */
  wide?: boolean;
  /**
   * Sabit piksel genişliği.
   *
   * Tablo `table-layout: fixed` çalışıyor ve bu ZORUNLU: satırlar
   * sanallaştırıldığı için her an yalnızca ~30 satır DOM'da duruyor, otomatik
   * yerleşimde kolon genişlikleri o anki satırların içeriğine göre hesaplanır
   * ve kaydırdıkça kolonlar zıplardı. Sabit genişlik ayrıca dönemler arasında
   * da tutarlılık verir — Temmuz'la Ocak'ta aynı kolon aynı yerde.
   */
  width: number;
}

/**
 * Varsayılan kolon düzeni.
 *
 * Ekteki Power BI "FİŞ HAREKETLERİ" raporunun sırasıyla başladı; maliyet
 * merkezi ve tutar, hareket metninin ÖNÜNE alındı — okuyan önce "kim harcadı,
 * ne kadar" görüyor, serbest metin ise en geniş kolon olduğu için ikisini
 * ekranın sağına itiyordu. Kullanıcı bunu sürükleyerek değiştirebilir
 * (`readColumnOrder`), burası yalnızca ilk açılıştaki hâl.
 */
export const DEFAULT_COLUMNS: readonly FixedCostColumn[] = [
  { field: "companyName", labelKey: "fc.col.company", wide: true, width: 230 },
  { field: "account", labelKey: "fc.col.account", width: 130 },
  { field: "category", labelKey: "fc.col.category", width: 190 },
  { field: "accountName", labelKey: "fc.col.accountName", wide: true, width: 210 },
  { field: "voucher", labelKey: "fc.col.voucher", width: 160 },
  { field: "costCenter", labelKey: "fc.col.costCenter", width: 190 },
  { field: "amountUsd", labelKey: "fc.col.amount", align: "right", width: 140 },
  { field: "description", labelKey: "fc.col.description", wide: true, width: 300 },
  { field: "invoiceDate", labelKey: "fc.col.invoiceDate", width: 120 },
  { field: "createdDate", labelKey: "fc.col.createdDate", width: 120 },
  { field: "dayDiff", labelKey: "fc.col.dayDiff", align: "right", width: 100 },
  { field: "createdBy", labelKey: "fc.col.createdBy", width: 130 },
  { field: "party", labelKey: "fc.col.party", wide: true, width: 210 },
];

/** Sıra numarası kolonunun genişliği — colgroup ile tablo gövdesi aynı
 *  sayıyı kullanmalı, yoksa yapışkan sol kolon kayar. */
export const ROW_NUMBER_WIDTH = 56;

const BY_FIELD = new Map(DEFAULT_COLUMNS.map((c) => [c.field, c]));

/**
 * Kolon sırası tercihi — bu tarayıcıda, `visibility.js`'teki
 * `tyrotrade-order-v1` ile aynı gerekçeyle: paylaşılabilir bir yer yok ve
 * Dataverse'e yazmak bu tercihin doğası değil. Yeni bir anahtar eklendiğinde
 * `src/data/appMeta.js` kaydına da girmeli (Ayarlar → depolama listesi).
 */
const ORDER_KEY = "tyrotrade-fixedcosts-columns-v1";

export function readColumnOrder(): FixedCostField[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(ORDER_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String) as FixedCostField[] : [];
  } catch {
    return [];
  }
}

export function writeColumnOrder(fields: FixedCostField[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(ORDER_KEY, JSON.stringify(fields));
  } catch {
    // Depolama dolu/kapalı — sıra bu oturumda geçerli kalır, yalnızca
    // kalıcı olmaz. Burada gürültü çıkarmak kullanıcıya bir şey kazandırmaz.
  }
}

export function clearColumnOrder(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(ORDER_KEY);
  } catch {
    // yok sayılır — bkz. writeColumnOrder
  }
}

/**
 * Kayıtlı sırayı kolon tanımlarına uygular.
 *
 * `visibility.js`'teki iki kuralın aynısı geçerli: kayıtta adı geçmeyen bir
 * kolon SONA eklenir (sonradan eklenen bir kolon, kurulmuş düzeni bozmadan
 * ama görünür şekilde gelir), kayıtta olup artık var olmayan bir alan ise
 * sessizce düşer.
 */
export function applyColumnOrder(order: readonly string[]): FixedCostColumn[] {
  if (!order.length) return [...DEFAULT_COLUMNS];
  const seen = new Set<string>();
  const ordered: FixedCostColumn[] = [];
  for (const field of order) {
    const col = BY_FIELD.get(field as FixedCostField);
    if (col && !seen.has(field)) {
      seen.add(field);
      ordered.push(col);
    }
  }
  for (const col of DEFAULT_COLUMNS) {
    if (!seen.has(col.field)) ordered.push(col);
  }
  return ordered;
}

/** Kayıtlı sıra varsayılandan farklı mı — "sırayı sıfırla" düğmesi bunu sorar. */
export function isDefaultOrder(columns: readonly FixedCostColumn[]): boolean {
  return (
    columns.length === DEFAULT_COLUMNS.length &&
    columns.every((c, i) => c.field === DEFAULT_COLUMNS[i].field)
  );
}

/* ─────────── Gösterge kartlarının açık/kapalı hâli ─────────── */

/**
 * Dört KPI kartı masaüstünde ~130px yer kaplıyor ve dönemi bir kez okuyup
 * tabloda çalışan kullanıcı için o yer tablonun. Tercih BU TARAYICIDA
 * hatırlanır: kapatan bir daha açmak zorunda kalmasın, açan da her sekmede
 * kapalı bulmasın.
 *
 * Üç sekmede ORTAK tek bir anahtar: kartlar üç sekmede de aynı şeridin aynı
 * yerinde duruyor, sekme başına ayrı hatırlamak "neden bu sekmede kapalı"
 * sorusunu doğururdu. Telefonu ilgilendirmez — orada zaten tek çubuk ve
 * kendi çekmecesi var (`KpiBar`).
 */
const KPI_KEY = "tyrotrade-fixedcosts-kpi-v1";

export function readKpiVisible(): boolean {
  if (typeof window === "undefined") return true;
  try {
    // VARSAYILAN AÇIK: kayıt yoksa kartlar görünür. Yalnızca açık bir
    // "kapat" tercihi onları gizler.
    return window.localStorage.getItem(KPI_KEY) !== "0";
  } catch {
    return true;
  }
}

export function writeKpiVisible(visible: boolean): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(KPI_KEY, visible ? "1" : "0");
  } catch {
    // yok sayılır — bkz. writeColumnOrder
  }
}
