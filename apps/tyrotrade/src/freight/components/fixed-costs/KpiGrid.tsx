import * as React from "react";

export function KpiGrid({ children }: { children: React.ReactNode }) {
  return (
    <div id="fc-kpi-cards" className="@container hidden shrink-0 md:block">
      <div className="grid grid-cols-2 gap-3 @[800px]:grid-cols-4">{children}</div>
    </div>
  );
}
