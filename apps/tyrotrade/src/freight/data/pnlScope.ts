import * as React from "react";
import type { BudgetPnlMonth, PnlExportYear, RealizedPnlMonth } from "@/freight/data/pnlExports";
import { usePnlData, type PnlState } from "@/freight/lib/pnl/pnlStore";

/**
 * P&L kartlarının veri kaynağı — kişi segmentle sınırlıysa (`tyro_pnlsegments`) aktarım o
 * segmentlerin TOPLAMINA indirgenir: ayın satırı = seçili segmentlerin toplamı, kırılım = yalnız
 * onlar. Kart ve detay paneli aynı kaynaktan okur (`usePnlScope`), konsolide rakam hiç gelmez.
 *
 * Segment kırılımı olmayan ay (`segments: null`) SIFIR değil "yok" demek; o ay sıfırlanır ve
 * kırılımı `null` kalır — konsolideyi göstermek kısıtı delerdi.
 *
 * Veri Dataverse'ten okunur (`usePnlData`); okunana kadar `status` "loading", okunamazsa "error"
 * — kartlar bu iki durumu "bu yıl hesaplanmadı"dan AYRI söyler.
 */
type Data = Record<string, PnlExportYear>;
interface Scope {
  data: Data;
  scoped: boolean;
  status: PnlState["status"];
  error: string | null;
}
const EMPTY: Data = {};
const PnlScopeContext = React.createContext<Scope>({ data: EMPTY, scoped: false, status: "loading", error: null });

const R_KEYS = ["qtyTons", "revenueUsd", "plUsd", "fixCostUsd", "ebitdaUsd", "netPlUsd"] as const;
const B_KEYS = ["budgetAmountUsd", "budgetQtyTons", "netPlUsd"] as const;

function scopeRealized(m: RealizedPnlMonth, keep: ReadonlySet<string>): RealizedPnlMonth {
  const segs = m.segments?.filter((s) => keep.has(s.segment)) ?? null;
  const out: RealizedPnlMonth = { ...m, tradeBudgetUsd: 0, segments: segs };
  for (const k of R_KEYS) out[k] = (segs ?? []).reduce((a, s) => a + (s[k] ?? 0), 0);
  return out;
}

function scopeBudget(m: BudgetPnlMonth, keep: ReadonlySet<string>): BudgetPnlMonth {
  const segs = m.segments?.filter((s) => keep.has(s.segment)) ?? null;
  const out: BudgetPnlMonth = { ...m, segments: segs };
  for (const k of B_KEYS) out[k] = (segs ?? []).reduce((a, s) => a + (s[k] ?? 0), 0);
  return out;
}

/** Aktarımı segment kümesine indirger (saf; test edilir). */
export function scopePnlExports(data: Data, keep: ReadonlySet<string>): Data {
  const out: Data = {};
  for (const [fy, year] of Object.entries(data)) {
    out[fy] = {
      ...year,
      realized: year.realized.map((m) => scopeRealized(m, keep)),
      budget: year.budget ? year.budget.map((m) => scopeBudget(m, keep)) : null,
      segmentGroups: null,
    };
  }
  return out;
}

export function PnlScopeProvider({
  segments,
  children,
}: {
  segments: ReadonlySet<string> | null;
  children: React.ReactNode;
}) {
  const pnl = usePnlData();
  const value = React.useMemo<Scope>(() => {
    const all = pnl.data?.exports ?? EMPTY;
    return {
      data: segments ? scopePnlExports(all, segments) : all,
      scoped: !!segments,
      status: pnl.status,
      error: pnl.error,
    };
  }, [pnl, segments]);
  return React.createElement(PnlScopeContext.Provider, { value }, children);
}

export function usePnlScope() {
  return React.useContext(PnlScopeContext);
}
