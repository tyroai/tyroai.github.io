import * as React from "react";
import {
  fetchBudgetCosts,
  budgetMonthWindow,
  type BudgetCostsResult,
  type BudgetWindow,
} from "@/freight/lib/dataverse/budgetCosts";
import { futureMaxIso } from "@/freight/lib/dataverse/fixedCosts";

/**
 * Seçili dönemin aylık bütçe planı — `useFixedCosts`'un aynası.
 *
 * Önbellek BELLEKTE (kalıcı depoya yazılmaz, aynı gerekçe: bu sayfanın
 * verisi mali plandır ve aynı tarayıcıyı kullanan başka birine bırakılmaz),
 * anahtar yuvarlanmış ay penceresidir. `ROW_BUDGET` gerekmez: bütçe satırı
 * 8 skaler alan taşıyor, serbest metin yok — tüm mali yıl 444 satır.
 *
 * `enabled` sekme tembel çekimi içindir: `client.ts` imzasında `AbortSignal`
 * yok, yani uçmuş bir istek gerçekten iptal edilemiyor. Çözüm isteği hiç
 * başlatmamak — kullanıcı Bütçe/P&L sekmesine geçene kadar tek bir sorgu
 * bile gitmez.
 */
const cache = new Map<string, BudgetCostsResult>();
const CACHE_LIMIT = 8;

function remember(key: string, result: BudgetCostsResult): void {
  cache.delete(key);
  cache.set(key, result);
  while (cache.size > CACHE_LIMIT) {
    const oldest = cache.keys().next();
    if (oldest.done) break;
    cache.delete(oldest.value);
  }
}

export interface UseBudgetCostsState {
  rows: BudgetCostsResult["rows"];
  /** Sorgunun kullandığı yuvarlanmış ay penceresi — arayüz bunu yazar. */
  window: BudgetWindow;
  fetchedAt: number | null;
  isLoading: boolean;
  isRefetching: boolean;
  error: string | null;
  refresh: () => void;
}

interface State {
  key: string;
  result: BudgetCostsResult | null;
  fetching: boolean;
  error: string | null;
}

export function useBudgetCosts(
  from: string,
  to: string,
  options?: { enabled?: boolean },
): UseBudgetCostsState {
  const enabled = options?.enabled ?? true;
  // Bütçe planı gelecek ayları da taşıyor; pencere bugünde kesilmemeli.
  // Gerçekleşen tarafı bu hook'u kullanmıyor, yani gelecek bir ay için
  // fiş taraması BAŞLAMAZ.
  const win = React.useMemo(() => budgetMonthWindow(from, to, futureMaxIso()), [from, to]);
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
    // başka dönemin bütçesi yeni tarihlerin altında bir an bile görünmemeli.
    setState((s) => ({
      key,
      result: s.key === key ? s.result : null,
      fetching: true,
      error: null,
    }));
    fetchBudgetCosts(win.from, win.to)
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
