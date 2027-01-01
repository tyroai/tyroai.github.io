import * as React from "react";
import {
  KEY_PREFIX,
  CACHE_UPDATED_EVENT,
  cacheFingerprint,
  readCache,
  type CacheUpdatedDetail,
} from "@/freight/lib/storage/entityCache";
import {
  SEGMENT_BUDGET_BY_MONTH_CACHE,
  buildSegmentBudgetMap,
  type SegmentBudgetMonthRow,
} from "@/freight/lib/dataverse/segmentBudget";

export function useSegmentBudgetMap(): Map<string, Map<string, number>> {
  const [fp, setFp] = React.useState(() =>
    cacheFingerprint(SEGMENT_BUDGET_BY_MONTH_CACHE)
  );
  React.useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (!e.key || e.key === `${KEY_PREFIX}${SEGMENT_BUDGET_BY_MONTH_CACHE}`) {
        setFp(cacheFingerprint(SEGMENT_BUDGET_BY_MONTH_CACHE));
      }
    };
    const onCache = (e: Event) => {
      const d = (e as CustomEvent<CacheUpdatedDetail>).detail;
      if (!d || d.entitySet === SEGMENT_BUDGET_BY_MONTH_CACHE) {
        setFp(cacheFingerprint(SEGMENT_BUDGET_BY_MONTH_CACHE));
      }
    };
    window.addEventListener("storage", onStorage);
    window.addEventListener(CACHE_UPDATED_EVENT, onCache);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener(CACHE_UPDATED_EVENT, onCache);
    };
  }, []);
  return React.useMemo(() => {
    const cached = readCache<SegmentBudgetMonthRow>(
      SEGMENT_BUDGET_BY_MONTH_CACHE
    );
    return buildSegmentBudgetMap(cached?.value ?? []);
  }, [fp]);
}
