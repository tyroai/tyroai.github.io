/**
 * Projeler tablosunun hücre biçimi: sayı, tutar, tarih, boş değer ve durum.
 *
 * `EntityRowsTable` masaüstü ızgarası ile mobil kart listesi aynı hücreyi
 * aynı yazsın diye tek yerde. Kurallar `docs/features/freight.md` →
 * "Projeler tablosu".
 */
import { getNumberLocale } from "@/lib/numberLocale";
import { erpDay } from "@/freight/lib/erpDate";
import { getFormattedValue } from "@/freight/lib/dataverse/formatted";

/**
 * Hangi tabloda olursa olsun ÖLÇÜ olan alanlar. Çağıranın verdiği
 * `numberColumns` listesine eklenir: gemi planı tablosu liste vermiyordu ve
 * tonaj "60,000.000000" diye F&O'nun sabit basamaklı metniyle basılıyordu.
 */
export const MEASURE_FIELDS: ReadonlySet<string> = new Set([
  "mserp_cargoquantity",
  "mserp_outturnquantity",
  "mserp_purchqty",
  "mserp_loadingtime",
  "mserp_transittime",
  "mserp_evacuationtime",
  "mserp_transfertime",
]);

/**
 * TUTAR alanları: her zaman iki ondalık. Aynı kolonda "1.416.189,53" ile
 * "34.361" yan yana okunmuyor. Birim fiyat burada YOK: "0,195" üç basamakla
 * anlamlı, ikiye yuvarlanınca başka bir fiyat olur.
 */
export const AMOUNT_FIELDS: ReadonlySet<string> = new Set([
  "mserp_amountcur",
  "mserp_lineamount",
  "mserp_amount",
  "mserp_netfreightamount",
]);

/** Değeri sakin bir hap içinde gösterilen durum alanları. */
export const STATUS_FIELDS: ReadonlySet<string> = new Set([
  "mserp_status",
  "mserp_voyagestatus",
]);

const CLOSED_STATUS = /clos|kapal|cancel|iptal|complet|tamam|finish|bitti/i;

/** Kapanmış bir işi anlatan durum soluk, gerisi marka tonunda. */
export function statusTone(label: string): "open" | "closed" {
  return CLOSED_STATUS.test(label) ? "closed" : "open";
}

function toNumber(v: unknown): number {
  if (typeof v === "number") return v;
  if (typeof v === "string" && v.trim() !== "") return Number(v);
  return NaN;
}

/**
 * Ölçü hücresi: dolgu sıfırları olmadan, gerçek küsürat korunarak (tavan
 * altı basamak, F&O'nun sakladığı ölçek). Sayı değilse `null`.
 */
export function formatMeasure(v: unknown): string | null {
  const n = toNumber(v);
  if (!Number.isFinite(n)) return null;
  return new Intl.NumberFormat(getNumberLocale(), {
    maximumFractionDigits: 6,
  }).format(n);
}

/** Tutar hücresi: sabit iki ondalık. Sayı değilse `null`. */
export function formatAmount(v: unknown): string | null {
  const n = toNumber(v);
  if (!Number.isFinite(n)) return null;
  return new Intl.NumberFormat(getNumberLocale(), {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(n);
}

const ISO_DAY = /^\d{4}-\d{2}-\d{2}(T|$)/;

/** ISO tarih metni mi (yalnız gün ya da gün + saat). */
export function isIsoDate(v: unknown): v is string {
  return typeof v === "string" && ISO_DAY.test(v);
}

/** F&O'nun "değer yok" yer tutucuları: seçenek kümeleri null yerine bunları yollar. */
export function isNullSentinel(v: string | undefined | null): boolean {
  if (!v) return false;
  const s = v.trim().toLowerCase();
  return (
    s === "" ||
    s === "0" ||
    s === "null" ||
    s === "(0 - null)" ||
    s === "0 - null" ||
    s === "—" ||
    s === "-"
  );
}

/** Ham değerin ekran metni (biçimli değer yoksa ya da yer tutucuysa). */
export function formatCell(v: unknown): string {
  if (v === null || v === undefined) return "";
  if (typeof v === "object") return JSON.stringify(v);
  // İstanbul günü (bkz. erpDate.ts): UTC tarih-saati kesmek günü bir erken basıyordu.
  if (isIsoDate(v)) {
    const day = erpDay(v);
    if (day) return day.split("-").reverse().join(".");
  }
  if (typeof v === "string" && isNullSentinel(v)) return "";
  // Etiketi tanımlanmamış F&O seçenek kodu (100M–1B arası dokuz basamak):
  // ham kodu göstermek yerine boş bırakılır.
  if (typeof v === "number" && Number.isInteger(v) && v >= 100_000_000 && v < 1_000_000_000) {
    return "";
  }
  if (typeof v === "string" && /^[12]\d{8}$/.test(v)) return "";
  return String(v);
}

/** Hücre balonundaki ham değer. */
export function formatCellTitle(v: unknown): string {
  if (v === null || v === undefined) return "";
  if (typeof v === "object") return JSON.stringify(v);
  return String(v);
}

/**
 * Bir hücrenin ekranda yazılacak metni.
 *
 * Sıra: tutar → ölçü → tarih → Dataverse'in biçimli değeri → ham değer.
 * Tarih biçimli değerden ÖNCE: o metin kişinin F&O dil ayarıyla geliyor
 * ("10/26/2026") ve uygulamanın geri kalanındaki gün.ay.yıl ile çelişiyordu.
 */
export function cellText(
  row: Record<string, unknown>,
  field: string,
  numberColumns: ReadonlySet<string>,
): string {
  const v = row[field];
  if (AMOUNT_FIELDS.has(field)) {
    const amount = formatAmount(v);
    if (amount !== null) return amount;
  }
  if (numberColumns.has(field) || MEASURE_FIELDS.has(field)) {
    const measured = formatMeasure(v);
    if (measured !== null) return measured;
  }
  if (isIsoDate(v)) return formatCell(v);
  const formatted = getFormattedValue(row, field);
  return isNullSentinel(formatted) ? formatCell(v) : (formatted ?? formatCell(v));
}

/** Kolon sağa mı dayanır (sayı kolonları). */
export function isNumericField(field: string, numberColumns: ReadonlySet<string>): boolean {
  return numberColumns.has(field) || MEASURE_FIELDS.has(field) || AMOUNT_FIELDS.has(field);
}
