import { getNumberLocale } from "@/lib/numberLocale";

export interface CurrencyParts {
  sign: string;
  pre: string;
  body: string;
  post: string;
  paren: boolean;
}

function split(parts: Intl.NumberFormatPart[]): {
  sign: string;
  pre: string;
  body: string;
  post: string;
} {
  let sign = "";
  let pre = "";
  let body = "";
  let post = "";
  let seenNum = false;
  for (const p of parts) {
    if (p.type === "minusSign" || p.type === "plusSign") {
      if (seenNum) body += p.value;
      else sign += p.value;
      continue;
    }
    if (p.type === "currency" || p.type === "literal") {
      if (seenNum) post += p.value;
      else pre += p.value;
      continue;
    }
    seenNum = true;
    body += p.value;
  }
  return { sign, pre, body, post };
}

export function formatCurrencyParts(
  amount: number,
  currency = "USD",
  opts?: { maximumFractionDigits?: number },
): CurrencyParts {
  const parts = new Intl.NumberFormat(getNumberLocale(), {
    style: "currency",
    currency,
    maximumFractionDigits: opts?.maximumFractionDigits ?? 0,
  }).formatToParts(amount);
  return { ...split(parts), paren: false };
}

export function formatAccountingCurrencyParts(
  amount: number,
  currency = "USD",
  opts?: { maximumFractionDigits?: number },
): CurrencyParts {
  const p = formatCurrencyParts(Math.abs(amount), currency, opts);
  return amount < 0 ? { ...p, paren: true } : p;
}
