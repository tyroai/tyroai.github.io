import { useCallback, useEffect, useMemo, useState } from "react";
import { tradeCall, TradeApiError } from "@/lib/tradeApi";
import {
  buildEmBiMonthDetail,
  type EmBiMonthDetailData,
  type EmBiRealized,
} from "@/freight/lib/selectors/emBiRealizedTable";
import type { RealizedPLMonthDetail, RealizedPLMonthRow } from "@/freight/lib/selectors/realizedPLTable";

// Ara servis Power BI'ı 40 sn bekler (`api/lib/config.js` › PBI_TIMEOUT_MS), yönetilen fonksiyon
// ~45 sn tanır. Tarayıcı daha erken keserse sunucu sonucu alıp saklasa da kart hata gösterir.
const BI_TIMEOUT_MS = 45_000;

export type EmBiErrorKind = "not-configured" | "forbidden" | "session" | "network" | "upstream";

interface State {
  key: string | null;
  data: EmBiRealized | null;
  error: EmBiErrorKind | null;
}

function errorKind(err: unknown): EmBiErrorKind {
  if (err instanceof TradeApiError) {
    if (err.code === "not-configured") return "not-configured";
    if (err.status === 403) return "forbidden";
    if (err.status === 401) return "session";
    if (err.status === 0) return "network";
  }
  return "upstream";
}

/**
 * Canlı K&Z tablosunun Power BI (Fabric) sürümü, ara servisten (`emBiRealized`). Yalnız `enabled`
 * iken (tam yönetici) istek gider; tarayıcı Fabric'e hiç gitmez. Yıl değişince yeniden sorar,
 * sunucu sonucu 30 dk bellekte tutar. `reload` elle tazeler.
 */
export function useEmBiRealized(fyStartYear: number, enabled: boolean) {
  const [state, setState] = useState<State>({ key: null, data: null, error: null });
  const [nonce, setNonce] = useState(0);
  const key = `${fyStartYear}:${nonce}`;

  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    tradeCall("emBiRealized", { query: { fy: String(fyStartYear) }, timeoutMs: BI_TIMEOUT_MS })
      .then((data) => alive && setState({ key, data: data as EmBiRealized, error: null }))
      .catch((err) => alive && setState({ key, data: null, error: errorKind(err) }));
    return () => {
      alive = false;
    };
  }, [enabled, fyStartYear, key]);

  const current = state.key === key;
  return {
    data: current ? state.data : null,
    error: current ? state.error : null,
    isLoading: enabled && !current,
    reload: () => setNonce((x) => x + 1),
  };
}

interface DetailState {
  key: string | null;
  data: EmBiMonthDetailData | null;
  error: EmBiErrorKind | null;
}

/**
 * Power BI tablosunda bir aya basınca açılan proje kırılımı (`emBiMonthDetail`). Panel hemen açılır,
 * veri gelene kadar `isLoading`; ayın bütçesi tıklanan satırdan gelir (BI'da proje bütçesi yok).
 * Yalnız `enabled` iken (tam yönetici) istek gider. Sunucu sonucu 30 dk bellekte tutar.
 */
export function useEmBiMonthDetail(enabled: boolean) {
  const [row, setRow] = useState<RealizedPLMonthRow | null>(null);
  const [nonce, setNonce] = useState(0);
  const [state, setState] = useState<DetailState>({ key: null, data: null, error: null });
  const key = row ? `${row.monthKey}:${nonce}` : null;

  useEffect(() => {
    if (!enabled || !row || !key) return;
    let alive = true;
    tradeCall("emBiMonthDetail", { query: { month: row.monthKey }, timeoutMs: BI_TIMEOUT_MS })
      .then((data) => alive && setState({ key, data: data as EmBiMonthDetailData, error: null }))
      .catch((err) => alive && setState({ key, data: null, error: errorKind(err) }));
    return () => {
      alive = false;
    };
  }, [enabled, row, key]);

  const current = key !== null && state.key === key;
  const data = current ? state.data : null;
  const detail = useMemo<RealizedPLMonthDetail | null>(
    () => (row && data ? buildEmBiMonthDetail(data, row.monthLabel, row.budgetUsd) : null),
    [row, data],
  );
  return {
    row,
    detail,
    error: current ? state.error : null,
    isLoading: enabled && row !== null && !current,
    open: useCallback((r: RealizedPLMonthRow) => setRow(r), []),
    close: useCallback(() => setRow(null), []),
    retry: useCallback(() => setNonce((x) => x + 1), []),
  };
}
