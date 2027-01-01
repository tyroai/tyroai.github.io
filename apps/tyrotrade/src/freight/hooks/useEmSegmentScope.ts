import * as React from "react";
import { usePnlSegmentScope } from "@/freight/hooks/useEmCard";
import { useSegmentBudgetMap } from "@/freight/hooks/useSegmentBudgetMap";
import { erpSegmentsForPnl } from "@/freight/data/pnlSegmentMap";

export function useEmErpSegments(): ReadonlySet<string> | null {
  const pnl = usePnlSegmentScope();
  return React.useMemo(() => (pnl ? erpSegmentsForPnl(pnl) : null), [pnl]);
}

export function scopeBySegment<T extends { segment?: string | null }>(
  items: T[],
  segs: ReadonlySet<string> | null,
): T[] {
  return segs ? items.filter((p) => !!p.segment && segs.has(p.segment)) : items;
}

export function scopeBudgetMap(
  map: Map<string, Map<string, number>>,
  segs: ReadonlySet<string> | null,
): Map<string, Map<string, number>> {
  return segs ? new Map([...map].filter(([seg]) => segs.has(seg))) : map;
}

export function useEmScopedProjects<T extends { segment?: string | null }>(projects: T[]): T[] {
  const segs = useEmErpSegments();
  return React.useMemo(() => scopeBySegment(projects, segs), [projects, segs]);
}

export function useEmSegmentBudgetMap(): Map<string, Map<string, number>> {
  const map = useSegmentBudgetMap();
  const segs = useEmErpSegments();
  return React.useMemo(() => scopeBudgetMap(map, segs), [map, segs]);
}
