import { parseAmount } from "@/freight/lib/detentionNotes";


export interface NoteAmount {
  usd: number;
  match: string;
}

export interface NoteParse {
  amounts: NoteAmount[];
  skipped: string[];
}

const CUR = String.raw`(?:USD|US\$|\$|EURO|EUR|€|TL|TRY|₺)`;
const NUM = String.raw`\d{1,3}(?:[ \u00a0]\d{3})+(?:[.,]\d{1,2})?|\d[\d.,']*\d|\d`;
const MONEY = new RegExp(
  String.raw`(?<![\p{L}\d.,])(?:(${CUR})\s*)?(${NUM})(?:\s*(k)(?![\p{L}]))?(?:\s*(${CUR})(?![\p{L}]))?`,
  "giu"
);

const DEMURRAGE_WORD = /DEM[UO]R\p{L}*/giu;
const OTHER_WORD =
  /DET[EA]N|DESPATCH|DISPATCH|DESPAT|D[İI]SPE[ÇC]|FA[İI]Z|INTEREST|\bSOH\b|GE[ÇC]\s*[ÖO]DEME/iu;
const BILLED_WORD = /[ÖO]DEND[İI]|\bPAID\b|FATURA\p{L}*\s+KES|FATURALAN|INVOICED/iu;
const RATE_AFTER = /^\s*(?:\/\s*(?:day|gün)|per\s*day|p\.?\s*d\b|daily|günlük|a\s*day)/i;

interface Money {
  start: number;
  end: number;
  value: number;
  currency: string;
  text: string;
}

function readMoney(m: RegExpExecArray | RegExpMatchArray): Money | null {
  const start = m.index ?? 0;
  let value = parseAmount(m[2]);
  if (value == null) return null;
  if (m[3] && /^\d{1,3}(?:[.,]\d+)?$/.test(m[2].trim())) value *= 1000;
  return {
    start,
    end: start + m[0].length,
    value,
    currency: (m[4] ?? m[1] ?? "").toUpperCase(),
    text: m[0].trim(),
  };
}

function allMoney(text: string): Money[] {
  const out: Money[] = [];
  for (const m of text.matchAll(MONEY)) {
    const money = readMoney(m);
    if (money) out.push(money);
  }
  return out;
}

const AFTER_COLON = new RegExp(
  String.raw`^(?:\s+(?:amount|tutar\p{L}*))?(?:\s*[:：=\-–—])+\s*`,
  "iu"
);
const BEFORE = new RegExp(
  String.raw`(?:^|[^\p{L}\d.,])(${CUR}\s*(?:${NUM})(?:\s*k)?(?:\s*${CUR})*|(?:${NUM})(?:\s*k)?(?:\s*${CUR})+)(?:\s+\p{L}{1,10})?\s*$`,
  "iu"
);
const AFTER_PLAIN = new RegExp(String.raw`^\s*(\p{L}{1,12}\s+)?(?=(?:${CUR}\s*)?\d)`, "iu");

function moneyAt(text: string, at: number): Money | null {
  MONEY.lastIndex = at;
  const m = MONEY.exec(text);
  MONEY.lastIndex = 0;
  return m && m.index === at ? readMoney(m) : null;
}

function labelledAmounts(text: string): Money[] {
  const out: Money[] = [];
  const taken = new Set<number>();
  const push = (m: Money | null) => {
    if (m && !taken.has(m.start)) {
      taken.add(m.start);
      out.push(m);
    }
  };
  for (const w of text.matchAll(DEMURRAGE_WORD)) {
    const end = (w.index ?? 0) + w[0].length;
    const rest = text.slice(end);
    const colon = AFTER_COLON.exec(rest);
    if (colon) {
      push(moneyAt(text, end + colon[0].length));
      continue;
    }
    const before = BEFORE.exec(text.slice(0, w.index ?? 0));
    if (before && !OTHER_WORD.test(before[0])) {
      const at = (w.index ?? 0) - before[0].length + before[0].indexOf(before[1]);
      push(moneyAt(text, at));
      continue;
    }
    const plain = AFTER_PLAIN.exec(rest);
    if (plain && !(plain[1] && OTHER_WORD.test(plain[1]))) {
      const m = moneyAt(text, end + plain[0].length);
      if (m?.currency) push(m);
    }
  }
  return out;
}

export function parseDemurrageNote(text: string | null | undefined): NoteParse {
  const out: NoteParse = { amounts: [], skipped: [] };
  const s = (text ?? "").trim();
  if (!s) return out;

  let found: Money[];
  DEMURRAGE_WORD.lastIndex = 0;
  if (DEMURRAGE_WORD.test(s)) {
    DEMURRAGE_WORD.lastIndex = 0;
    found = labelledAmounts(s);
  } else if (OTHER_WORD.test(s) || BILLED_WORD.test(s)) {
    found = [];
  } else {
    const money = allMoney(s);
    found = money.filter(
      (m) => m.currency !== "" || (money.length === 1 && m.text === s)
    );
  }

  for (const m of found) {
    if (RATE_AFTER.test(s.slice(m.end))) continue;
    if (!(m.value > 0)) continue;
    if (m.currency && m.currency !== "USD" && m.currency !== "US$" && m.currency !== "$") {
      out.skipped.push(m.text);
      continue;
    }
    out.amounts.push({ usd: m.value, match: m.text });
  }
  return out;
}
