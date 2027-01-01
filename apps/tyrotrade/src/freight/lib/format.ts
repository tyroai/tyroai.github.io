import { getNumberLocale } from "@/lib/numberLocale";

const trCollator = new Intl.Collator("tr", { sensitivity: "base" });

const nfCache = new Map<string, Intl.NumberFormat>();
function numberFormat(opts: Intl.NumberFormatOptions): Intl.NumberFormat {
  const locale = getNumberLocale();
  const key = `${locale}|${JSON.stringify(opts)}`;
  let nf = nfCache.get(key);
  if (!nf) {
    nf = new Intl.NumberFormat(locale, opts);
    nfCache.set(key, nf);
  }
  return nf;
}

export const formatCurrency = (
  amount: number,
  currency: string = "USD",
  opts?: { maximumFractionDigits?: number }
): string =>
  numberFormat({
    style: "currency",
    currency,
    maximumFractionDigits: opts?.maximumFractionDigits ?? 0,
  }).format(amount);

export const formatAccountingCurrency = (
  amount: number,
  currency: string = "USD",
  opts?: { maximumFractionDigits?: number }
): string =>
  amount < 0
    ? `(${formatCurrency(Math.abs(amount), currency, opts)})`
    : formatCurrency(amount, currency, opts);

export const formatCompactCurrency = (
  amount: number,
  currency: string = "USD"
): string =>
  numberFormat({
    style: "currency",
    currency,
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(amount);

export const formatTons = (kg: number): string => {
  const tons = kg / 1000;
  return numberFormat({
    maximumFractionDigits: 0,
  }).format(tons);
};

export const formatNumber = (n: number, fractionDigits = 0): string =>
  numberFormat({
    maximumFractionDigits: fractionDigits,
    minimumFractionDigits: fractionDigits,
  }).format(n);

export const formatFreightRate = (
  value: number,
  currency: string = "USD",
  withUnit: boolean = true
): string => {
  const n = numberFormat({
    maximumFractionDigits: 2,
  }).format(value);
  return withUnit ? `${n} ${currency}/t` : n;
};

export const formatDate = (iso: string | null | undefined): string => {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("tr-TR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(d);
};

export const formatDateShort = (iso: string | null | undefined): string => {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("tr-TR", {
    day: "2-digit",
    month: "2-digit",
  }).format(d);
};

export const trSort = trCollator.compare;

export const formatRelativeTime = (date: Date, now: Date): string => {
  const ms = date.getTime() - now.getTime();
  const days = Math.round(ms / (1000 * 60 * 60 * 24));
  if (days === 0) return "bugün";
  if (days === 1) return "yarın";
  if (days === -1) return "dün";
  if (days > 0) return `${days} gün sonra`;
  return `${Math.abs(days)} gün önce`;
};
