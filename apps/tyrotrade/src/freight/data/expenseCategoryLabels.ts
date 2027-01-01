
function norm(raw: string): string {
  return raw.trim().replace(/\s+/g, " ").toLocaleLowerCase("tr").replace(/ı/g, "i");
}

import { DEFAULT_CATEGORIES as DEFAULT_GROUPS } from "@/lib/fixtures/world";

import { MORE_CATEGORIES as GROUPS } from "@/lib/fixtures/world";

const LABELS = new Map<string, string>([
  ...DEFAULT_GROUPS.map(([raw, label]) => [norm(raw), label] as [string, string]),
  ...GROUPS.flatMap(([label, raws]) => raws.map((raw) => [norm(raw), label] as [string, string])),
]);
const DEFAULT_RAWS = new Set(DEFAULT_GROUPS.map(([raw]) => norm(raw)));
const DEFAULT_RAW_BY_LABEL = new Map(DEFAULT_GROUPS.map(([raw, label]) => [label, raw]));

export function categoryLabel(raw: string | undefined | null): string {
  const value = String(raw ?? "").trim();
  if (!value) return "";
  return LABELS.get(norm(value)) ?? value;
}

export function categoryOriginal(raw: string | undefined | null): string | undefined {
  const value = String(raw ?? "").trim();
  if (!value) return undefined;
  const label = LABELS.get(norm(value));
  return label && label !== value ? value : undefined;
}

export function categoryKey(raw: string): string {
  const label = LABELS.get(norm(raw));
  if (!label) return raw;
  return DEFAULT_RAW_BY_LABEL.get(label) ?? label;
}

export function isDefaultCategory(raw: string): boolean {
  return DEFAULT_RAWS.has(norm(raw));
}

const RESTRICTED_LABELS: ReadonlySet<string> = new Set(["Personnel"]);

export function isRestrictedCategory(raw: string): boolean {
  return RESTRICTED_LABELS.has(categoryLabel(raw));
}

export function isHoldingAllocation(raw: string): boolean {
  return categoryLabel(raw) === "Holding Allocation";
}
