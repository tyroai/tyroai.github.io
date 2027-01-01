import * as React from "react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ProjectsEmptyState } from "@/freight/components/projects/ProjectsEmptyState";
import { useEmOverview } from "@/freight/hooks/useEmOverview";
import { useEnergyOverviewStyle } from "@/hooks/useEnergyOverviewStyle";
import { useOverviewData } from "@/nonagro/overview/blank";
import { DetailPanel, type DetailState, type Origin } from "@/nonagro/overview/Detail";
import { useOverviewLive } from "@/nonagro/surface";
import type { InsightTarget } from "@/nonagro/overview/model";
import { MonthSheet } from "@/nonagro/overview/MonthSheet";
import { PeriodSheet } from "@/nonagro/overview/PeriodSheet";
import { useEnergyOverviewModel } from "@/nonagro/overview/useEnergyOverviewModel";
import { SharpView, WidgetView } from "@/nonagro/overview/views";
import "@/nonagro/overview/overview.css";

function originOf(el: HTMLElement): Origin {
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2 - window.innerWidth / 2, y: r.top + r.height / 2 - window.innerHeight / 2 };
}

export function EnergyOverviewPage() {
  const vm = useOverviewData(useEmOverview());
  const live = useOverviewLive();
  const m = useEnergyOverviewModel(vm);
  const style = useEnergyOverviewStyle();
  const [detail, setDetail] = React.useState<DetailState | null>(null);
  React.useEffect(() => {
    document.documentElement.setAttribute("data-eo-page", "");
    return () => document.documentElement.removeAttribute("data-eo-page");
  }, []);
  const { setDrawerKpi } = vm;
  const onInsight = React.useCallback(
    (target: InsightTarget) => {
      if (target === "period") setDrawerKpi("period");
      else if (target === "budget") document.getElementById("eo-chart")?.scrollIntoView({ behavior: "smooth", block: "center" });
      else setDetail({ kind: target });
    },
    [setDrawerKpi],
  );

  if (live && vm.isEmpty) return <ProjectsEmptyState />;
  const View = style === "sharp" ? SharpView : WidgetView;
  return (
    <ScrollArea className="eo-page h-full" data-view={style === "sharp" ? "sharp" : "widget"}>
      <View
        vm={vm}
        m={m}
        onList={(kind, from) => setDetail({ kind, origin: originOf(from) })}
        onVessel={(projectNo, from) => setDetail({ vessel: projectNo, origin: originOf(from) })}
        onInsight={onInsight}
      />
      <MonthSheet vm={vm} usd={m.usd} />
      <PeriodSheet vm={vm} m={m} />
      <DetailPanel detail={detail} onClose={() => setDetail(null)} vm={vm} m={m} view={style === "sharp" ? "sharp" : "widget"} />
    </ScrollArea>
  );
}
