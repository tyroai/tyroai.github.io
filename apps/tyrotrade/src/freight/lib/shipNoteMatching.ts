
export const MATCH_TOLERANCE_USD = 1;

export interface NoteItem {
  usd: number;
  date: string | null;
  billed: boolean;
}

export const NOTE_SIDES = [
  {
    field: "mserp_trydemurragereasondesc",
    dates: ["mserp_tryloadenddate", "mserp_trydeparturedatebl"],
  },
  {
    field: "mserp_trydischargedemurragedesc",
    dates: ["mserp_trydischargeenddate", "mserp_arrivaldate"],
  },
] as const;

export function dropBilledNotes(
  notes: NoteItem[],
  billed: { usd: number }[],
  onMatch: (usd: number) => void
): NoteItem[] {
  if (notes.length === 0 || billed.length === 0) return notes;
  const free = billed.map((b) => b.usd);
  const kept: NoteItem[] = [];
  for (const n of notes) {
    const i = free.findIndex(
      (usd) => !Number.isNaN(usd) && Math.abs(usd - n.usd) <= MATCH_TOLERANCE_USD
    );
    if (i >= 0) {
      free[i] = Number.NaN;
      onMatch(n.usd);
    } else {
      kept.push(n);
    }
  }
  const rest = free.filter((usd) => !Number.isNaN(usd));
  if (rest.length < 2) return kept;
  const restSum = rest.reduce((s, usd) => s + usd, 0);
  return kept.filter((n) => {
    if (Math.abs(n.usd - restSum) > MATCH_TOLERANCE_USD) return true;
    onMatch(n.usd);
    return false;
  });
}

export function firstLocalDate(
  s: Record<string, unknown>,
  fields: readonly string[]
): string | null {
  for (const f of fields) {
    const v = s[f];
    const raw = (typeof v === "string" ? v : v == null ? "" : String(v)).trim();
    if (!raw) continue;
    const d = new Date(raw);
    if (Number.isNaN(d.getTime()) || d.getFullYear() < 2000) continue;
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${d.getFullYear()}-${m}-${day}`;
  }
  return null;
}

export function inWindow(
  date: string | null,
  from: string | null,
  to: string | null
): boolean {
  if (!from || !to) return true;
  if (!date) return false;
  return date >= from && date <= to;
}
