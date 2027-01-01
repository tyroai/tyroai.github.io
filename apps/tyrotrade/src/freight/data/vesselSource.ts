import * as React from "react";
import { tradeCall, TradeApiError } from "@/lib/tradeApi";
import { useAccess } from "@/hooks/useAccess";

export type VesselSourceMode = "erp" | "fabric";
type Status = "idle" | "loading" | "ready" | "error";

interface FabricShipPlan {
  rows: Record<string, unknown>[];
  etlDate: string | null;
  fetchedAt: string;
}

export interface VesselSource {
  available: boolean;
  mode: VesselSourceMode;
  setMode: (m: VesselSourceMode) => void;
  status: Status;
  etlDate: string | null;
  retry: () => void;
}

const NONE: VesselSource = {
  available: false,
  mode: "erp",
  setMode: () => {},
  status: "idle",
  etlDate: null,
  retry: () => {},
};

const SourceContext = React.createContext<VesselSource>(NONE);
export const ShipRowsOverrideContext = React.createContext<Record<string, unknown>[] | null>(null);

const TIMEOUT_MS = 45_000;
let rememberedMode: VesselSourceMode = "erp";
let lastData: FabricShipPlan | null = null;

export function VesselSourceProvider({ children }: { children: React.ReactNode }) {
  const { isAdmin } = useAccess();
  const [mode, setModeState] = React.useState<VesselSourceMode>(rememberedMode);
  const [data, setData] = React.useState<FabricShipPlan | null>(lastData);
  const [failed, setFailed] = React.useState<number | null>(null);
  const [nonce, setNonce] = React.useState(0);

  const active = isAdmin && mode === "fabric";
  const want = active && !data;

  React.useEffect(() => {
    if (!want) return;
    let alive = true;
    tradeCall("fabricShipPlan", { timeoutMs: TIMEOUT_MS })
      .then((d) => {
        if (!alive) return;
        lastData = d as FabricShipPlan;
        setData(lastData);
      })
      .catch((err) => {
        if (!alive) return;
        console.warn("[vesselSource] Power BI gemi planı okunamadı:", err instanceof TradeApiError ? err.code : err);
        setFailed(nonce);
      });
    return () => {
      alive = false;
    };
  }, [want, nonce]);

  const status: Status = !active ? "idle" : data ? "ready" : failed === nonce ? "error" : "loading";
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
      retry: () => setNonce((x) => x + 1),
    }),
    [isAdmin, mode, status, data],
  );
  const override = active && data ? data.rows : null;

  return React.createElement(
    SourceContext.Provider,
    { value },
    React.createElement(ShipRowsOverrideContext.Provider, { value: override }, children),
  );
}

export function useVesselSource(): VesselSource {
  return React.useContext(SourceContext);
}
