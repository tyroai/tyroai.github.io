
const PREFIX = "tyrotrade-dm-columns-v1:";

function keyFor(tableId: string): string {
  return PREFIX + tableId;
}

export function readColumnOrder(tableId: string): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(keyFor(tableId));
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

export function writeColumnOrder(tableId: string, fields: string[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(keyFor(tableId), JSON.stringify(fields));
  } catch {
  }
}

export function clearColumnOrder(tableId: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(keyFor(tableId));
  } catch {
  }
}

export function applyColumnOrder(available: string[], saved: string[]): string[] {
  if (saved.length === 0) return available;
  const set = new Set(available);
  const ordered = saved.filter((f) => set.has(f));
  const seen = new Set(ordered);
  for (const f of available) if (!seen.has(f)) ordered.push(f);
  return ordered;
}

export function isDefaultOrder(available: string[], saved: string[]): boolean {
  if (saved.length === 0) return true;
  const applied = applyColumnOrder(available, saved);
  return applied.every((f, i) => f === available[i]);
}
