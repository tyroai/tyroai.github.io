import * as React from "react";
import {
  fetchPlannedCosts,
  plannedMonthWindow,
  type PlannedCostsResult,
  type PlannedWindow,
} from "@/freight/lib/dataverse/plannedCosts";
import { futureMaxIso } from "@/freight/lib/dataverse/fixedCosts";

/**
 * Seçili dönemin PLANLANAN gideri — `useBudgetCosts`'un aynası.
 *
 * Aynı önbellek deseni: BELLEKTE tutulur (kalıcı depoya yazılmaz, çünkü bu
 * sayfanın verisi mali plandır ve aynı tarayıcıyı kullanan başka birine
 * bırakılmaz), anahtar yuvarlanmış ay penceresidir.
 *
 * `enabled` sekme tembel çekimi içindir: `client.ts` imzasında `AbortSignal`
 * yok, yani uçmuş bir istek gerçekten iptal edilemiyor. Çözüm isteği hiç
 * başlatmamak — kullanıcı Planlanan sekmesine geçene kadar tek bir sorgu
 * bile gitmez.
 *
 * Önbellek Bütçe hook'unun önbelleğinden AYRI: aynı pencere anahtarı iki
 * farklı entity'yi adresliyor, tek harita paylaşılsaydı bir sekme diğerinin
 * satırlarını gösterirdi.
 */
const cache = new Map<string, PlannedCostsResult>();
const CACHE_LIMIT = 8;

function remember(key: string, result: PlannedCostsResult): void {
  cache.delete(key);
  cache.set(key, result);
  while (cache.size > CACHE_LIMIT) {
    const oldest = cache.keys().next();
    if (oldest.done) break;
    cache.delete(oldest.value);
  }
}

export interface UsePlannedCostsState {
  rows: PlannedCostsResult["rows"];
  /** Sorgunun kullandığı yuvarlanmış ay penceresi — arayüz bunu yazar. */
  window: PlannedWindow;
  fetchedAt: number | null;
  isLoading: boolean;
  isRefetching: boolean;
  error: string | null;
  refresh: () => void;
}

interface State {
  key: string;
  result: PlannedCostsResult | null;
  fetching: boolean;
  error: string | null;
}

export function usePlannedCosts(
  from: string,
  to: string,
  options?: { enabled?: boolean },
): UsePlannedCostsState {
  const enabled = options?.enabled ?? true;
  // Plan gelecek ayları da taşıyor (ölçüldü: kayıtlar 2026-07 ve 2027-07);
  // pencere bugünde kesilmemeli.
  const win = React.useMemo(() => plannedMonthWindow(from, to, futureMaxIso()), [from, to]);
  const key = `${win.from}..${win.to}`;

  const [state, setState] = React.useState<State>(() => {
    const cached = cache.get(key);
    return {
      key,
      result: cached ?? null,
      fetching: enabled && !cached,
      error: null,
    };
  });

  const [reloadToken, setReloadToken] = React.useState(0);
  const skipCacheRef = React.useRef(false);

  React.useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    const skipCache = skipCacheRef.current;
    skipCacheRef.current = false;
    const cached = skipCache ? undefined : cache.get(key);
    if (cached) {
      setState({ key, result: cached, fetching: false, error: null });
      return;
    }
    // Yenile (aynı anahtar) eldeki sonucu KORUR; dönem değişimi düşürür —
    // başka dönemin planı yeni tarihlerin altında bir an bile görünmemeli.
    setState((s) => ({
      key,
      result: s.key === key ? s.result : null,
      fetching: true,
      error: null,
    }));
    fetchPlannedCosts(win.from, win.to)
      .then((result) => {
        remember(key, result);
        if (!cancelled) setState({ key, result, fetching: false, error: null });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setState((s) => ({
          key,
          result: s.key === key ? s.result : null,
          fetching: false,
          error: err instanceof Error ? err.message : String(err),
        }));
      });
    return () => {
      cancelled = true;
    };
  }, [key, win.from, win.to, reloadToken, enabled]);

  const refresh = React.useCallback(() => {
    cache.delete(key);
    skipCacheRef.current = true;
    setReloadToken((n) => n + 1);
  }, [key]);

  return {
    rows: state.result?.rows ?? [],
    window: win,
    fetchedAt: state.result?.fetchedAt ?? null,
    isLoading: state.fetching && state.result === null,
    isRefetching: state.fetching && state.result !== null,
    error: state.error,
    refresh,
  };
}
