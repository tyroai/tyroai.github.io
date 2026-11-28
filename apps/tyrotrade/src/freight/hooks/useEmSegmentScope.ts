import * as React from "react";
import { usePnlSegmentScope } from "@/freight/hooks/useEmCard";
import { useSegmentBudgetMap } from "@/freight/hooks/useSegmentBudgetMap";
import { erpSegmentsForPnl } from "@/freight/data/pnlSegmentMap";

/**
 * E.M Bakış'ın CANLI kartları için kişinin P&L segment kapsamı (`tyro_pnlsegments`), ERP
 * proje segmentlerine çevrilmiş (`pnlSegmentMap.ts`). `null` = kısıt yok.
 *
 * Aktarım kartı (Bütçe × Gerçekleşen) rapor segmentleriyle `pnlScope.ts`ten daralıyor; bu
 * hook aynı kişinin projeden kurulan kartlarını (Live Realized P&L, Dönem Performansı,
 * detay panelleri) daraltır. Yoksa Nigeria'yla sınırlanan kişi canlı tabloda bütün
 * masanın K&Z'sini görürdü.
 */
export function useEmErpSegments(): ReadonlySet<string> | null {
  const pnl = usePnlSegmentScope();
  return React.useMemo(() => (pnl ? erpSegmentsForPnl(pnl) : null), [pnl]);
}

/** Saf daraltma (test edilir): kapsam yoksa AYNI referans döner. */
export function scopeBySegment<T extends { segment?: string | null }>(
  items: T[],
  segs: ReadonlySet<string> | null,
): T[] {
  return segs ? items.filter((p) => !!p.segment && segs.has(p.segment)) : items;
}

/** Saf daraltma (test edilir): bütçe haritasında yalnız kapsamdaki segmentler kalır. */
export function scopeBudgetMap(
  map: Map<string, Map<string, number>>,
  segs: ReadonlySet<string> | null,
): Map<string, Map<string, number>> {
  return segs ? new Map([...map].filter(([seg]) => segs.has(seg))) : map;
}

/** E.M Bakış'ın proje kümesi, kişinin P&L segment kapsamına daraltılmış. */
export function useEmScopedProjects<T extends { segment?: string | null }>(projects: T[]): T[] {
  const segs = useEmErpSegments();
  return React.useMemo(() => scopeBySegment(projects, segs), [projects, segs]);
}

/** Segment bütçe haritası, aynı kapsama daraltılmış (Live Realized'ın Bütçe kolonu). */
export function useEmSegmentBudgetMap(): Map<string, Map<string, number>> {
  const map = useSegmentBudgetMap();
  const segs = useEmErpSegments();
  return React.useMemo(() => scopeBudgetMap(map, segs), [map, segs]);
}
