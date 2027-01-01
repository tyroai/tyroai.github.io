import { getDateNameLocale } from "@/lib/numberLocale";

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

export function shortMonth(d: Date): string {
  return shortMonthFormatter().format(d);
}

export function fyMonthLabel(d: Date): string {
  return `${shortMonth(d)}-${String(d.getFullYear()).slice(-2)}`;
}

export function fyMonthLabelFromKey(monthKey: string): string {
  const [y, m] = monthKey.split("-").map(Number);
  return fyMonthLabel(new Date(y, m - 1, 1));
}
