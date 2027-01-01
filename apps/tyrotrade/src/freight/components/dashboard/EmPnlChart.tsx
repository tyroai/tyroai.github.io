import type { ComponentProps } from "react";
import { PnlScopeProvider } from "@/freight/data/pnlScope";
import { useEmCard, usePnlSegmentScope } from "@/freight/hooks/useEmCard";
import { LockedCard } from "@/freight/components/overview/LockedCard";
import { PnlExportChart } from "./PnlExportChart";

export function EmPnlChart(props: ComponentProps<typeof PnlExportChart>) {
  const allowed = useEmCard("pnl");
  const segments = usePnlSegmentScope();
  if (!allowed) return <LockedCard titleKey="dash.locked.pnl" />;
  return (
    <PnlScopeProvider segments={segments}>
      <PnlExportChart {...props} />
    </PnlScopeProvider>
  );
}
