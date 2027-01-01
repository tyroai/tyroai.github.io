import * as React from "react";
import { tradeCall, TradeApiError } from "@/lib/tradeApi";
import { useAccess } from "@/hooks/useAccess";
import type { DemurrageProjectRow, DetentionInvoiceRow } from "@/freight/lib/dataverse/demurrage";
import type { VesselSource, VesselSourceMode } from "@/freight/data/vesselSource";


export interface FabricDemurrageLine {
  projectNo: string;
  expenseNum: string;
  usd: number;
  lines: number;
  date: string | null;
}

export interface ExposureOverride {
  shipRows: Record<string, unknown>[];
  demurrage: FabricDemurrageLine[];
  detention: DetentionInvoiceRow[];
  fetchedAt: string;
  etlDate: string | null;
  reload: () => void;
}

export const ExposureOverrideContext = React.createContext<ExposureOverride | null>(null);

const NONE: VesselSource = {
  available: false,
  mode: "erp",
  setMode: () => {},
  status: "idle",
  etlDate: null,
  retry: () => {},
};
const SourceContext = React.createContext<VesselSource>(NONE);

const TIMEOUT_MS = 45_000;
let rememberedMode: VesselSourceMode = "erp";
let lastData: Omit<ExposureOverride, "reload"> | null = null;

export function ExposureSourceProvider({ children }: { children: React.ReactNode }) {
  const { isAdmin } = useAccess();
  const [mode, setModeState] = React.useState<VesselSourceMode>(rememberedMode);
  const [data, setData] = React.useState(lastData);
  const [failed, setFailed] = React.useState<number | null>(null);
  const [nonce, setNonce] = React.useState(0);
  const [fetched, setFetched] = React.useState(0);

  const active = isAdmin && mode === "fabric";
  const want = active && (!data || fetched !== nonce);

  React.useEffect(() => {
    if (!want) return;
    let alive = true;
    Promise.all([
      tradeCall("fabricShipPlan", { timeoutMs: TIMEOUT_MS }),
      tradeCall("fabricExposure", { timeoutMs: TIMEOUT_MS }),
    ])
      .then(([ship, exp]) => {
        if (!alive) return;
        const s = ship as { rows: Record<string, unknown>[] };
        const e = exp as { demurrage: FabricDemurrageLine[]; detention: DetentionInvoiceRow[]; etlDate: string | null; fetchedAt: string };
        lastData = { shipRows: s.rows, demurrage: e.demurrage, detention: e.detention, etlDate: e.etlDate, fetchedAt: e.fetchedAt };
        setData(lastData);
        setFetched(nonce);
      })
      .catch((err) => {
        if (!alive) return;
        console.warn("[exposureSource] Power BI okunamadı:", err instanceof TradeApiError ? err.code : err);
        setFailed(nonce);
      });
    return () => {
      alive = false;
    };
  }, [want, nonce]);

  const status = !active ? "idle" : failed === nonce ? "error" : data ? "ready" : "loading";
  const reload = React.useCallback(() => setNonce((x) => x + 1), []);
  const value = React.useMemo<VesselSource>(
    () => ({
      available: isAdmin,
      mode: isAdmin ? mode : "erp",
      setMode: (m) => {
        rememberedMode = m;
        setModeState(m);
      },
      status,
      etlDate: data?.etlDate ?? null,
      retry: reload,
    }),
    [isAdmin, mode, status, data, reload],
  );
  const override = React.useMemo<ExposureOverride | null>(
    () => (active && data ? { ...data, reload } : null),
    [active, data, reload],
  );

  return React.createElement(
    SourceContext.Provider,
    { value },
    React.createElement(ExposureOverrideContext.Provider, { value: override }, children),
  );
}

export function useExposureSource(): VesselSource {
  return React.useContext(SourceContext);
}

export function fabricDemurrageRows(
  lines: FabricDemurrageLine[],
  from: string | null,
  to: string | null,
): DemurrageProjectRow[] {
  const by = new Map<string, DemurrageProjectRow>();
  for (const l of lines) {
    const d = l.date ? l.date.slice(0, 10) : null;
    if (from && to && (!d || d < from || d > to)) continue;
    let p = by.get(l.projectNo);
    if (!p) {
      p = { projectNo: l.projectNo, totalUsd: 0, lineCount: 0, latestDate: null, invoices: [] };
      by.set(l.projectNo, p);
    }
    p.totalUsd += l.usd;
    p.lineCount += l.lines;
    if (l.date && (!p.latestDate || l.date > p.latestDate)) p.latestDate = l.date;
    p.invoices.push({ usd: l.usd, date: l.date });
  }
  return [...by.values()].sort((a, b) => b.totalUsd - a.totalUsd);
}
