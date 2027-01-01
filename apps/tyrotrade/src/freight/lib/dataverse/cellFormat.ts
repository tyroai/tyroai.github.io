import { getNumberLocale } from "@/lib/numberLocale";
import { erpDay } from "@/freight/lib/erpDate";
import { getFormattedValue } from "@/freight/lib/dataverse/formatted";

export const MEASURE_FIELDS: ReadonlySet<string> = new Set([
  "mserp_cargoquantity",
  "mserp_outturnquantity",
  "mserp_purchqty",
  "mserp_loadingtime",
  "mserp_transittime",
  "mserp_evacuationtime",
  "mserp_transfertime",
]);

export const AMOUNT_FIELDS: ReadonlySet<string> = new Set([
  "mserp_amountcur",
  "mserp_lineamount",
  "mserp_amount",
  "mserp_netfreightamount",
]);

export const STATUS_FIELDS: ReadonlySet<string> = new Set([
  "mserp_status",
  "mserp_voyagestatus",
]);

const CLOSED_STATUS = /clos|kapal|cancel|iptal|complet|tamam|finish|bitti/i;

export function statusTone(label: string): "open" | "closed" {
  return CLOSED_STATUS.test(label) ? "closed" : "open";
}

function toNumber(v: unknown): number {
  if (typeof v === "number") return v;
  if (typeof v === "string" && v.trim() !== "") return Number(v);
  return NaN;
}

export function formatMeasure(v: unknown): string | null {
  const n = toNumber(v);
  if (!Number.isFinite(n)) return null;
  return new Intl.NumberFormat(getNumberLocale(), {
    maximumFractionDigits: 6,
  }).format(n);
}

export function formatAmount(v: unknown): string | null {
  const n = toNumber(v);
  if (!Number.isFinite(n)) return null;
  return new Intl.NumberFormat(getNumberLocale(), {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(n);
}

const ISO_DAY = /^\d{4}-\d{2}-\d{2}(T|$)/;

export function isIsoDate(v: unknown): v is string {
  return typeof v === "string" && ISO_DAY.test(v);
}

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

export function formatCell(v: unknown): string {
  if (v === null || v === undefined) return "";
  if (typeof v === "object") return JSON.stringify(v);
  if (isIsoDate(v)) {
    const day = erpDay(v);
    if (day) return day.split("-").reverse().join(".");
  }
  if (typeof v === "string" && isNullSentinel(v)) return "";
  if (typeof v === "number" && Number.isInteger(v) && v >= 100_000_000 && v < 1_000_000_000) {
    return "";
  }
  if (typeof v === "string" && /^[12]\d{8}$/.test(v)) return "";
  return String(v);
}

export function formatCellTitle(v: unknown): string {
  if (v === null || v === undefined) return "";
  if (typeof v === "object") return JSON.stringify(v);
  return String(v);
}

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

export function isNumericField(field: string, numberColumns: ReadonlySet<string>): boolean {
  return numberColumns.has(field) || MEASURE_FIELDS.has(field) || AMOUNT_FIELDS.has(field);
}
