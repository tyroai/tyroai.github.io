import * as React from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { Layers, ChevronLeft } from "@/freight/icons";
import { useProjects } from "@/freight/hooks/useProjects";
import { ProjectList } from "@/freight/components/projects/ProjectList";
import { ProjectsEmptyState } from "@/freight/components/projects/ProjectsEmptyState";
import { RouteMap } from "@/freight/components/map/RouteMap";
import { MapErrorBoundary } from "@/freight/components/map/MapErrorBoundary";
import { ProjectOverviewCard } from "@/freight/components/details/ProjectOverviewCard";
import { CommoditySalesCard } from "@/freight/components/details/CommoditySalesCard";
import { ExpectedRealizedExpenseCard } from "@/freight/components/details/ExpectedRealizedExpenseCard";
import { BudgetSalesCard } from "@/freight/components/details/BudgetSalesCard";
import { BudgetPLCard } from "@/freight/components/details/BudgetPLCard";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { useIsMobile } from "@/freight/hooks/useMediaQuery";
import { AdvancedFilter } from "@/freight/components/filters/AdvancedFilter";
import { VesselSourceToggle } from "@/freight/components/projects/VesselSourceToggle";
import { MultiSelectCombobox } from "@/freight/components/ui/multi-select-combobox";
import { useBrandAccent } from "@/freight/hooks/useBrandAccent";
import { vesselRoute } from "@/freight/routes";
import { useLocale } from "@/hooks/useLocale";
import { useAccess } from "@/hooks/useAccess";
import { scopeProjectsBySegment } from "@/access";
import {
  applyProjectFilter,
  extractAvailableOptions,
  makeEmptyFilters,
  VESSEL_OPS_DEFAULT_STATUSES,
  type ProjectFilterState,
} from "@/freight/lib/filters/projectFilters";
import { cn } from "@/lib/utils";

type MobileView = "list" | "map" | "details";

const PROJECTS_SHIP_PLAN_DEFAULT = true;

const PROJECTS_DEFAULT_VOYAGE_STATUSES = VESSEL_OPS_DEFAULT_STATUSES;

export function ProjectsPage() {
  const { t } = useLocale();
  const { projectId } = useParams<{ projectId?: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const isMobile = useIsMobile();
  const { projects: allProjects, isEmpty } = useProjects();
  const access = useAccess();
  const rawProjects = React.useMemo(
    () => scopeProjectsBySegment(allProjects, access) as typeof allProjects,
    [allProjects, access],
  );
  const now = new Date();

  const [filters, setFilters] = React.useState<ProjectFilterState>(() => {
    const base = makeEmptyFilters({
      includeWithoutShipPlan: PROJECTS_SHIP_PLAN_DEFAULT,
      period: "all",
    });
    return {
      ...base,
      voyageStatuses: new Set(PROJECTS_DEFAULT_VOYAGE_STATUSES),
    };
  });

  React.useEffect(() => {
    const st = location.state as {
      focusProjectNo?: string;
      focusSegments?: string[];
      focusVoyageStatuses?: string[];
      focusAll?: boolean;
      focusPeriod?: ProjectFilterState["period"];
      focusFyKey?: string | null;
    } | null;
    const focusNo = st?.focusProjectNo;
    const focusSegments = st?.focusSegments?.filter(Boolean) ?? [];
    const focusVoyage = st?.focusVoyageStatuses?.filter(Boolean) ?? [];
    if (
      !focusNo &&
      focusSegments.length === 0 &&
      focusVoyage.length === 0 &&
      !st?.focusAll
    )
      return;
    setFilters((f) => ({
      ...f,
      ...(focusNo ? { projectNos: new Set([focusNo]) } : {}),
      ...(focusSegments.length > 0
        ? { segments: new Set(focusSegments) }
        : {}),
      voyageStatuses: new Set(focusVoyage),
      ...(st?.focusPeriod
        ? { period: st.focusPeriod, fyKey: st.focusFyKey ?? null }
        : {}),
    }));
    window.history.replaceState({}, "");
  }, [location.state]);

  const projects = React.useMemo(() => {
    const filtered = applyProjectFilter(rawProjects, filters, now);
    return [...filtered].sort((a, b) => {
      const segA = (a.segment ?? "").trim();
      const segB = (b.segment ?? "").trim();
      if (segA === "" && segB !== "") return 1;
      if (segA !== "" && segB === "") return -1;
      if (segA !== segB) return segA.localeCompare(segB, "tr");
      return a.projectNo.localeCompare(b.projectNo);
    });
  }, [rawProjects, filters]);

  const initialId = projectId ?? projects[0]?.projectNo ?? null;
  const [selectedId, setSelectedId] = React.useState<string | null>(initialId);

  React.useEffect(() => {
    if (projectId && projectId !== selectedId) {
      setSelectedId(projectId);
    }
  }, [projectId, selectedId]);

  React.useEffect(() => {
    if (selectedId !== null) return;
    if (projects.length === 0) return;
    const firstId = projects[0].projectNo;
    setSelectedId(firstId);
    navigate(vesselRoute(firstId), { replace: true });
  }, [projects, selectedId, navigate]);

  const didSyncUrl = React.useRef(false);
  React.useEffect(() => {
    if (!didSyncUrl.current) {
      didSyncUrl.current = true;
      if (!projectId && selectedId) {
        navigate(vesselRoute(selectedId), { replace: true });
      }
    }
  }, []);

  const [mobileView, setMobileView] = React.useState<MobileView>(projectId ? "details" : "list");
  const firstLocation = React.useRef(location.key);
  React.useEffect(() => {
    if (!isMobile || location.key === firstLocation.current) return;
    setMobileView((location.state as { mobileDetail?: boolean } | null)?.mobileDetail ? "details" : "list");
  }, [isMobile, location.key, location.state]);

  const selected =
    rawProjects.find((p) => p.projectNo === selectedId) ?? null;

  const handleSelect = React.useCallback(
    (id: string) => {
      setSelectedId(id);
      navigate(vesselRoute(id), isMobile ? { state: { mobileDetail: true } } : { replace: true });
      if (isMobile) setMobileView("details");
    },
    [navigate, isMobile, setMobileView],
  );

  const filterTrigger = (
    <>
    { }
    <VesselSourceToggle variant="classic" />
    <AdvancedFilter
      projects={rawProjects}
      filters={filters}
      onChange={setFilters}
      shipPlanDefault={PROJECTS_SHIP_PLAN_DEFAULT}
      periodDefault="all"
      resultCount={projects.length}
      totalCount={rawProjects.length}
      iconOnly
    />
    </>
  );

  const accent = useBrandAccent();
  const segmentOptions = React.useMemo(() => {
    const scoped = applyProjectFilter(
      rawProjects,
      { ...filters, segments: new Set<string>() },
      now
    );
    return extractAvailableOptions(scoped).segments;
  }, [rawProjects, filters]);
  const segmentTrigger = (
    <MultiSelectCombobox
      options={segmentOptions}
      selected={filters.segments}
      onChange={(next) => setFilters({ ...filters, segments: next })}
      placeholder={t("proj.list.segmentSelect")}
      searchPlaceholder={t("proj.list.segmentSearch")}
      accent={accent}
      compact
      raised
      leadingIcon={
        <Layers
          className="size-4 shrink-0"
          strokeWidth={2.25}
          style={{ color: accent.solid }}
          aria-hidden
        />
      }
      triggerClassName="w-full px-3.5 gap-2 text-[0.875rem]"
    />
  );

  if (isMobile) {
    return (
      <div className="h-full flex flex-col gap-2">
        <MobileTabs view={mobileView} setView={setMobileView} hasSelection={!!selected} />
        <div className="flex-1 overflow-hidden">
          {mobileView === "list" && (
            <ProjectList
              projects={projects}
              totalCount={rawProjects.length}
              selectedId={selectedId}
              onSelect={handleSelect}
              segmentTrigger={segmentTrigger}
              segmentSelectedCount={filters.segments.size}
              filterTrigger={filterTrigger}
            />
          )}
          {mobileView === "map" && (
            <div className="h-full flex flex-col gap-2">
              {selected && (
                <Button
                  variant="glass"
                  size="sm"
                  onClick={() => setMobileView("list")}
                  className="self-start"
                >
                  <ChevronLeft className="size-3.5" />
                  {t("proj.mobile.backToProjects")}
                </Button>
              )}
              <div className="flex-1">
                <MapErrorBoundary
                  message={t("proj.map.failed")}
                  hint={t("proj.map.failedHint")}
                >
                  <RouteMap project={selected} />
                </MapErrorBoundary>
              </div>
            </div>
          )}
          {mobileView === "details" && selected && (
            <ScrollArea className="h-full">
              <div className="space-y-3 pb-4">
                <ProjectOverviewCard project={selected} />
                <CommoditySalesCard project={selected} />
                <ExpectedRealizedExpenseCard project={selected} />
                <BudgetSalesCard project={selected} />
                <BudgetPLCard project={selected} />
              </div>
            </ScrollArea>
          )}
        </div>
      </div>
    );
  }

  if (isEmpty) {
    return <ProjectsEmptyState />;
  }

  return (
    <div className="@container/vessels h-full">
      <div
        className={cn(
          "h-full grid gap-3",
          "grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]",
          "@[700px]:grid-cols-[minmax(0,340px)_minmax(0,1fr)]",
          "@[980px]:grid-cols-[300px_minmax(0,1fr)_340px]",
          "@[1240px]:grid-cols-[324px_minmax(0,1fr)_360px]",
          "@[1500px]:grid-cols-[364px_minmax(0,1fr)_400px]",
        )}
      >
        <div className="min-h-0 min-w-0 overflow-hidden">
          <ProjectList
            projects={projects}
            totalCount={rawProjects.length}
            selectedId={selectedId}
            onSelect={handleSelect}
            segmentTrigger={segmentTrigger}
            segmentSelectedCount={filters.segments.size}
            filterTrigger={filterTrigger}
          />
        </div>

        {
}
        <div className="hidden min-h-0 min-w-0 overflow-hidden @[980px]:block">
          <MapErrorBoundary
            message={t("proj.map.failed")}
            hint={t("proj.map.failedHint")}
          >
            <RouteMap project={selected} />
          </MapErrorBoundary>
        </div>

        <div className="min-h-0 min-w-0 overflow-hidden">
          {selected ? (
            <ScrollArea className="h-full pr-1">
              <div className="space-y-3">
                <ProjectOverviewCard project={selected} />
                <CommoditySalesCard project={selected} />
                <ExpectedRealizedExpenseCard project={selected} />
                <BudgetSalesCard project={selected} />
                <BudgetPLCard project={selected} />
              </div>
            </ScrollArea>
          ) : (
            <div className="h-full grid place-items-center text-muted-foreground text-sm">
              {t("proj.detailPlaceholder")}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function MobileTabs({
  view,
  setView,
  hasSelection,
}: {
  view: MobileView;
  setView: (v: MobileView) => void;
  hasSelection: boolean;
}) {
  const { t } = useLocale();
  const items: Array<{ key: MobileView; label: string }> = [
    { key: "list", label: t("proj.tabs.list") },
    { key: "map", label: t("proj.tabs.map") },
    { key: "details", label: t("proj.tabs.details") },
  ];
  return (
    <div className="glass rounded-2xl p-1 flex items-center gap-1">
      {items.map((it) => (
        <button
          key={it.key}
          type="button"
          onClick={() => setView(it.key)}
          disabled={it.key !== "list" && !hasSelection}
          className={cn(
            "flex-1 px-3 py-1.5 rounded-xl text-xs font-medium transition-all relative z-[3]",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40",
            view === it.key
              ?
                "bg-gradient-to-r from-brand-from via-brand-via to-brand-to text-white shadow-sm"
              : "text-muted-foreground disabled:opacity-40 hover:text-foreground"
          )}
        >
          {it.key === "map" && <Layers className="inline size-3 mr-1" />}
          {it.label}
        </button>
      ))}
    </div>
  );
}
