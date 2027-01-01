import type { ProjectFilterState } from "@/freight/lib/filters/projectFilters";
import { STAGES, type Lens, type Stage } from "./model";

export interface ListParams {
  p: string | null;
  open: boolean;
  q: string;
  stage: Stage | null;
  lens: Lens | null;
}

const LENSES: readonly Lens[] = ["risk", "arrivals", "exposure", "pl"];

function oneOf<T extends string>(v: string | null, allowed: readonly T[]): T | null {
  return v && (allowed as readonly string[]).includes(v) ? (v as T) : null;
}

export function parseListParams(search: string | URLSearchParams): ListParams {
  const sp = typeof search === "string" ? new URLSearchParams(search) : search;
  const p = (sp.get("p") ?? "").trim() || null;
  return {
    p,
    open: !!p && sp.get("open") === "1",
    q: sp.get("q") ?? "",
    stage: oneOf(sp.get("stage"), STAGES),
    lens: oneOf(sp.get("lens"), LENSES),
  };
}

export function writeListParams(search: string | URLSearchParams, next: Partial<ListParams>): string {
  const sp = new URLSearchParams(search);
  const put = (k: string, v: string | null | undefined) => (v ? sp.set(k, v) : sp.delete(k));
  if ("p" in next) put("p", next.p);
  if ("open" in next) put("open", next.open ? "1" : null);
  if ("q" in next) put("q", next.q?.trim() ? next.q : null);
  if ("stage" in next) put("stage", next.stage);
  if ("lens" in next) put("lens", next.lens);
  if (!sp.get("p")) sp.delete("open");
  return sp.toString();
}

export function filtersToJson(f: ProjectFilterState): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(f)) out[k] = v instanceof Set ? [...v] : v;
  return out;
}

export function filtersFromJson(json: unknown, fallback: ProjectFilterState): ProjectFilterState {
  if (!json || typeof json !== "object") return fallback;
  const src = json as Record<string, unknown>;
  const out: Record<string, unknown> = { ...fallback };
  for (const [k, def] of Object.entries(fallback)) {
    const v = src[k];
    if (def instanceof Set) {
      if (Array.isArray(v) && v.every((x) => typeof x === "string")) out[k] = new Set(v);
    } else if (k === "fyKey") {
      if (v === null || typeof v === "string") out[k] = v;
    } else if (v !== undefined && typeof v === typeof def) {
      out[k] = v;
    }
  }
  return out as unknown as ProjectFilterState;
}
