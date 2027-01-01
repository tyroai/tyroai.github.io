import { CENTER_PARENT, ENERGY_CENTER_LABELS } from "@/freight/lib/definitions/definitionsState";



export type GroupSection = "trade" | "energy";

export function costCenterParent(canonical: string, section: GroupSection = "trade"): string | null {
  const key = canonical.trim().toUpperCase();
  if (section === "energy" && !ENERGY_CENTER_LABELS.has(key)) return null;
  return CENTER_PARENT.get(key) ?? null;
}

export function groupByParent<T>(
  items: readonly T[],
  canonicalOf: (item: T) => string,
  section: GroupSection = "trade",
): Array<{ kind: "group"; name: string; items: T[] } | { kind: "item"; item: T }> {
  const out: Array<{ kind: "group"; name: string; items: T[] } | { kind: "item"; item: T }> = [];
  const groups = new Map<string, { kind: "group"; name: string; items: T[] }>();
  for (const item of items) {
    const parent = costCenterParent(canonicalOf(item), section);
    if (!parent) {
      out.push({ kind: "item", item });
      continue;
    }
    let g = groups.get(parent);
    if (!g) {
      g = { kind: "group", name: parent, items: [] };
      groups.set(parent, g);
      out.push(g);
    }
    g.items.push(item);
  }
  return out;
}
