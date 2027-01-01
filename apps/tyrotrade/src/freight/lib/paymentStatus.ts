
const CURRENCY = "usd|eur|try|tl|\\$|€|₺";

const NUMBER_TOKEN = /\d[\d.,]*\d|\d/g;

const DATE_LIKE = /^\d{1,2}[.,]\d{1,2}[.,]\d{2,4}$/;

function toAmount(token: string): number | null {
  const digitsOnly = token.replace(/[^\d]/g, "");
  if (!digitsOnly) return null;

  const sep = Math.max(token.lastIndexOf(","), token.lastIndexOf("."));
  let normalised: string;
  if (sep === -1) {
    normalised = digitsOnly;
  } else {
    const decimals = token.slice(sep + 1).replace(/[^\d]/g, "");
    normalised =
      decimals.length === 3
        ? digitsOnly
        : `${token.slice(0, sep).replace(/[^\d]/g, "")}.${decimals}`;
  }

  const n = Number(normalised);
  return Number.isFinite(n) && n > 0 ? n : null;
}

export function parsePaymentBalance(status: string | null | undefined): number | null {
  const raw = (status ?? "")
    .trim()
    .replace(/(\d)\s(\d{3})(?!\d)/g, "$1$2")
    .replace(/(\d)\s(\d{3})(?!\d)/g, "$1$2");
  if (!raw) return null;

  const currencyBefore = new RegExp(`(?:${CURRENCY})\\s*$`, "i");
  const currencyAfter = new RegExp(`^\\s*(?:${CURRENCY})`, "i");

  let best: number | null = null;
  let bestHasCurrency = false;

  NUMBER_TOKEN.lastIndex = 0;
  for (let m = NUMBER_TOKEN.exec(raw); m; m = NUMBER_TOKEN.exec(raw)) {
    const token = m[0];
    if (DATE_LIKE.test(token)) continue;

    const before = raw.slice(0, m.index);
    const after = raw.slice(m.index + token.length);

    if (/%\s*$/.test(before) || /^\s*%/.test(after)) continue;
    if (/-$/.test(before)) continue;

    const amount = toAmount(token);
    if (amount == null) continue;

    const hasCurrency = currencyBefore.test(before) || currencyAfter.test(after);
    if (hasCurrency && !bestHasCurrency) {
      best = amount;
      bestHasCurrency = true;
    } else if (hasCurrency === bestHasCurrency && (best == null || amount > best)) {
      best = amount;
    }
  }

  return best;
}

export function isAmountOnly(status: string | null | undefined): boolean {
  const raw = (status ?? "").trim();
  if (!raw) return false;
  if (/\p{L}/u.test(raw.replace(/usd|eur|try|tl/gi, ""))) return false;
  return parsePaymentBalance(raw) != null;
}

export function paymentStatusLabel(status: string | null | undefined): string {
  const raw = (status ?? "").trim();
  if (!raw) return "";

  const firstDigit = raw.search(/\d/);
  if (firstDigit === -1) return raw;
  if (firstDigit > 0) {
    const head = raw.slice(0, firstDigit).replace(/[\s\-–—:;,.]+$/, "").trim();
    if (head) return head;
  }

  const rest = raw
    .replace(/\d[\d.,]*/g, " ")
    .replace(/(^|\s)(usd|eur|try|tl|\$|€|₺)(\s|$)/gi, " ")
    .replace(/[\s\-–—:;,]+/g, " ")
    .trim();
  return rest || raw;
}



export type PaymentStatusCode = "Pending" | "Completed";

export interface PaymentInfo {
  status: PaymentStatusCode | null;
  balance: number | null;
  docDate: string | null;
  legacy: boolean;
  raw: string;
}

const SEPARATOR = " - ";
const SPLIT_RE = /\s+-\s+/;

const STATUS_WORDS: Record<string, PaymentStatusCode> = {
  pending: "Pending",
  completed: "Completed",
};

const DOC_DATE_RE = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/;

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

export function formatDocDate(iso: string | null | undefined): string {
  if (!iso) return "";
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!m) return "";
  return `${m[3]}.${m[2]}.${m[1]}`;
}

export function formatDocAmount(amount: number | null | undefined): string {
  if (amount == null || !Number.isFinite(amount) || amount <= 0) return "";
  const fixed = Math.round(amount * 100) / 100;
  const whole = Math.trunc(fixed);
  const cents = Math.round((fixed - whole) * 100);
  const grouped = String(whole).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return cents > 0 ? `$${grouped},${pad(cents)}` : `$${grouped}`;
}

export function encodePaymentStatus(info: {
  status: PaymentStatusCode | null;
  balance: number | null;
  docDate: string | null;
}): string {
  const parts: string[] = [];
  if (info.status) parts.push(info.status);
  const amount = formatDocAmount(info.balance);
  if (amount) parts.push(amount);
  const date = formatDocDate(info.docDate);
  if (date) parts.push(date);
  return parts.join(SEPARATOR);
}

function classify(part: string): { kind: "status" | "date" | "amount"; value: unknown } | null {
  const t = part.trim();
  if (!t) return null;

  const word = STATUS_WORDS[t.toLowerCase()];
  if (word) return { kind: "status", value: word };

  const d = DOC_DATE_RE.exec(t);
  if (d) {
    const day = Number(d[1]);
    const month = Number(d[2]);
    const year = Number(d[3]);
    const dt = new Date(Date.UTC(year, month - 1, day));
    if (dt.getUTCFullYear() === year && dt.getUTCMonth() === month - 1 && dt.getUTCDate() === day) {
      return { kind: "date", value: `${year}-${pad(month)}-${pad(day)}` };
    }
    return null;
  }

  const amount = parsePaymentBalance(t);
  if (amount != null) return { kind: "amount", value: amount };
  return null;
}

export function decodePaymentStatus(raw: string | null | undefined): PaymentInfo {
  const text = (raw ?? "").trim();
  const empty: PaymentInfo = { status: null, balance: null, docDate: null, legacy: false, raw: text };
  if (!text) return empty;

  const parts = text.split(SPLIT_RE);
  let status: PaymentStatusCode | null = null;
  let balance: number | null = null;
  let docDate: string | null = null;
  let unmatched = 0;

  for (const part of parts) {
    const c = classify(part);
    if (!c) {
      unmatched++;
      continue;
    }
    if (c.kind === "status" && status == null) status = c.value as PaymentStatusCode;
    else if (c.kind === "date" && docDate == null) docDate = c.value as string;
    else if (c.kind === "amount" && balance == null) balance = c.value as number;
    else unmatched++;
  }

  if (status == null) {
    const lower = text.toLocaleLowerCase("en-US");
    if (/bekl|pending|waiting/.test(lower)) status = "Pending";
    else if (/ödend|odend|tamamlan|completed|paid/.test(lower)) status = "Completed";
    if (balance == null) balance = parsePaymentBalance(text);
  }

  const canonical = encodePaymentStatus({ status, balance, docDate });
  return {
    status,
    balance,
    docDate,
    legacy: unmatched > 0 || canonical.replace(/\s+/g, "") !== text.replace(/\s+/g, ""),
    raw: text,
  };
}
