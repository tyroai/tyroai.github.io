import { CENTER_LABEL_PAIRS, CENTER_PARENT, definitionsVersion } from "@/freight/lib/definitions/definitionsState";


function norm(raw: string): string {
  return raw.trim().replace(/\s+/g, " ").toLocaleLowerCase("tr").replace(/ı/g, "i");
}

let built = -1;
const LABELS = new Map<string, string>();

function labels(): Map<string, string> {
  if (built !== definitionsVersion()) {
    LABELS.clear();
    for (const [raw, canonical] of CENTER_LABEL_PAIRS) LABELS.set(norm(raw), canonical);
    built = definitionsVersion();
  }
  return LABELS;
}

export function costCenterLabel(raw: string | undefined | null): string {
  const value = String(raw ?? "").trim();
  if (!value) return "";
  return labels().get(norm(value)) ?? value;
}

export function costCenterOriginal(raw: string | undefined | null): string | undefined {
  const value = String(raw ?? "").trim();
  if (!value) return undefined;
  const label = labels().get(norm(value));
  return label && label !== value ? value : undefined;
}

export function costCenterSearchText(raw: string | undefined | null): string {
  const label = costCenterLabel(raw);
  return `${label}\n${CENTER_PARENT.get(label.trim().toUpperCase()) ?? ""}`;
}
