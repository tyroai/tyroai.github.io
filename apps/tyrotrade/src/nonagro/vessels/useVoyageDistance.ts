import * as React from "react";
import type { Voyage } from "./model";
import { useFleetRoutes } from "./useFleetRoutes";

const KM_PER_NM = 1.852;

export interface VoyageDistance {
  totalNm: number;
  doneNm: number;
  leftNm: number;
  sea: boolean;
}

export function useVoyageDistance(v: Voyage, progress: number = v.progress): VoyageDistance | null {
  const one = React.useMemo(() => [v], [v]);
  const [r] = useFleetRoutes(one);
  if (!r) return null;
  const totalNm = r.g.totalKm / KM_PER_NM;
  const p = Math.max(0, Math.min(1, progress));
  return { totalNm, doneNm: totalNm * p, leftNm: totalNm * (1 - p), sea: r.sea };
}
