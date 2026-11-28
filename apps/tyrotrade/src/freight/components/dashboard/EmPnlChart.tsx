import type { ComponentProps } from "react";
import { PnlScopeProvider } from "@/freight/data/pnlScope";
import { useEmCard, usePnlSegmentScope } from "@/freight/hooks/useEmCard";
import { LockedCard } from "@/freight/components/overview/LockedCard";
import { PnlExportChart } from "./PnlExportChart";

/**
 * E.M Bakış'ın "Bütçe × Gerçekleşen P&L" kartı, kişinin yetkisiyle: kart kapalıysa kilitli kutu,
 * segmentle sınırlıysa (`tyro_pnlsegments`) grafik ve detay yalnız o segmentlerin toplamını gösterir.
 */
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
