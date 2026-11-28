import { NO_SEGMENT, OTHER } from "./model";

/** Segmentin şeritteki tonu: sıraya göre vurgunun koyudan açığa tonları; "Diğer" ve segmentsiz nötr. */
export function toneOf(key: string, index: number): string {
  if (key === OTHER || key === NO_SEGMENT || index > 4) return "var(--pjs-t5)";
  return `var(--pjs-t${index})`;
}

/** Segmentin ekrandaki adı; "Diğer" ve boş segment sözlükten. */
export function segmentName(key: string, t: (k: string) => string): string {
  if (key === OTHER) return t("pjs.seg.other");
  if (key === NO_SEGMENT) return t("pjs.seg.none");
  return key;
}
