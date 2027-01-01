
export interface DetentionAmount {
  usd: number;
  match: string;
}

export interface DetentionParse {
  amounts: DetentionAmount[];
  skipped: string[];
}

const DETENTION_RE =
  /DET[EA]N\p{L}*[\s:：=\-–—]*((?:\d[\d.,'\s]*\d)|\d)\s*(USD|US\$|\$|EUR|€|EURO|TL|TRY|₺)?/giu;

const RATE_AFTER = /^\s*(?:\/\s*(?:day|gün)|per\s*day|p\.?\s*d\b|daily|günlük|a\s*day)/i;

export function parseDetention(text: string | null | undefined): DetentionParse {
  const out: DetentionParse = { amounts: [], skipped: [] };
  if (!text) return out;
  for (const m of text.matchAll(DETENTION_RE)) {
    const rawNum = m[1];
    const currency = (m[2] ?? "").toUpperCase();
    const after = text.slice((m.index ?? 0) + m[0].length);
    if (RATE_AFTER.test(after)) continue;
    const value = parseAmount(rawNum);
    if (value == null || value <= 0) continue;
    if (currency && currency !== "USD" && currency !== "US$" && currency !== "$") {
      out.skipped.push(m[0].trim());
      continue;
    }
    out.amounts.push({ usd: value, match: m[0].trim() });
  }
  return out;
}

export function parseAmount(raw: string): number | null {
  const s = raw.replace(/[\s']/g, "");
  if (!/^\d[\d.,]*$/.test(s)) return null;
  const lastDot = s.lastIndexOf(".");
  const lastComma = s.lastIndexOf(",");
  if (lastDot >= 0 && lastComma >= 0) {
    const dec = lastDot > lastComma ? "." : ",";
    const thou = dec === "." ? "," : ".";
    return toNumber(s.split(thou).join("").replace(dec, "."));
  }
  const sep = lastDot >= 0 ? "." : lastComma >= 0 ? "," : null;
  if (!sep) return toNumber(s);
  const groups = s.split(sep);
  const last = groups[groups.length - 1];
  const middle = groups.slice(1, -1);
  if (last.length === 3 && middle.every((g) => g.length === 3)) {
    return toNumber(groups.join(""));
  }
  if (last.length >= 1 && last.length <= 2) {
    return toNumber(`${groups.slice(0, -1).join("")}.${last}`);
  }
  return null;
}

function toNumber(s: string): number | null {
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}
