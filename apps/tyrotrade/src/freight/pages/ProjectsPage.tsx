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

// Ship-plan filter retired from the UI — all pages now include
// projects without vessel plans by default (Karayolu projects,
// exception IDs like ORGANIK01, etc. used to silently disappear).
// Kept as a constant for back-compat with `shipPlanDefault` prop.
const PROJECTS_SHIP_PLAN_DEFAULT = true;

/** Vessel Projects landing-page filter defaults. Sefer Takibi page is
 *  operationally focused — the user opens it to triage voyages that
 *  are NOT closed/cancelled. Default scope:
 *   - Period: "all" (every historical FY pulled in)
 *   - Sefer Durumu: To Be Nominated + Nominated + Commenced (active
 *     pipeline only; Completed/Closed/Cancelled hidden until user
 *     toggles them in)
 *  User can override at any time via the popover — these are just
 *  the "fresh visit" starting values. */
const PROJECTS_DEFAULT_VOYAGE_STATUSES = VESSEL_OPS_DEFAULT_STATUSES;

export function ProjectsPage() {
  const { t } = useLocale();
  const { projectId } = useParams<{ projectId?: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const isMobile = useIsMobile();
  const { projects: allProjects, isEmpty } = useProjects();
  // Segment kapsamı (`VESSEL_SEGMENT_SCOPE`) EN BAŞTA: liste, harita, süzgeç
  // seçenekleri ve derin bağlantının sefer araması hep bu diziden okuyor,
  // yani kapsam dışı bir sefer adresle de açılamıyor. Kapsamsız kullanıcıda
  // dizi aynı referansla döner.
  const access = useAccess();
  const rawProjects = React.useMemo(
    () => scopeProjectsBySegment(allProjects, access) as typeof allProjects,
    [allProjects, access],
  );
  const now = new Date();

  // Filter state lifted from ProjectList so the AdvancedFilter (rendered
  // inside ProjectList's header) can still drive a unified state shape
  // shared with Dashboard / Veri Yönetimi. The page-level layout is
  // unchanged — the trigger sits next to the search input as before.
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

  // Deep-link from another page — supports three focus payloads:
  //   focusProjectNo      → single-project pin (KPI drawer, Trade Cost,
  //                         Genel Bakış list rows)
  //   focusSegments       → pre-filter to a segment set (Genel Bakış
  //                         group/segment cards)
  //   focusVoyageStatuses → pre-filter to specific voyage statuses
  //                         (Genel Bakış "bekleyen" insight)
  // focusPeriod/focusFyKey optionally carry the source page's period so
  // landing counts match what the user clicked. The state is consumed
  // once and wiped via `window.history.replaceState` so back-button /
  // hot reload doesn't re-apply; every chip stays user-clearable.
  React.useEffect(() => {
    const st = location.state as {
      focusProjectNo?: string;
      focusSegments?: string[];
      focusVoyageStatuses?: string[];
      /** "Show me everything" — clears the default voyage-status
       *  narrowing without pinning anything (Genel Bakış hero card). */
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
    // The default voyage-status narrowing is replaced wholesale: either
    // by the explicit focus set, or cleared entirely — deep links can
    // point at Completed/Closed voyages (payment-pending rows, Trade
    // Cost drill-downs) which the default active-status set would hide,
    // leaving an EMPTY left rail.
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
    // Drop the navigation state so a back-button round trip / hot reload
    // doesn't re-trigger this effect. `replaceState` preserves the URL
    // (including the hash for HashRouter) and clears the state slot.
    window.history.replaceState({}, "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.state]);

  // Filtered + sorted in the same shape ProjectList renders so that
  // `projects[0]` (used by the auto-select effect below) always points
  // at the row the user sees on top of the left rail. Sort: segment
  // ASC (empty bucketed last) → projectNo ASC inside each segment.
  // The free-text search filter still lives inside ProjectList (it
  // narrows `projects` further without changing the order).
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
    // `now` recomputes per render but is string-equal stable.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rawProjects, filters]);

  const initialId = projectId ?? projects[0]?.projectNo ?? null;
  const [selectedId, setSelectedId] = React.useState<string | null>(initialId);

  React.useEffect(() => {
    if (projectId && projectId !== selectedId) {
      setSelectedId(projectId);
    }
  }, [projectId, selectedId]);

  // Initial selection: when `selectedId` is null AND projects arrive
  // (cache hydration after mount), pick the first project. Stops there
  // — does NOT re-fire on filter changes that exclude the current
  // selection, because that path tripped React error #185 ("Maximum
  // update depth exceeded") under fast combobox toggles. The previous
  // selection survives a filter change; if the user wants the next
  // visible row, they click it explicitly.
  React.useEffect(() => {
    if (selectedId !== null) return;
    if (projects.length === 0) return;
    const firstId = projects[0].projectNo;
    setSelectedId(firstId);
    navigate(vesselRoute(firstId), { replace: true });
  }, [projects, selectedId, navigate]);

  // Sync initial selection into URL when projects were already loaded on mount
  // (e.g. mock mode) — useState initialiser sets selectedId but URL stays at
  // /projects, so useMatch in TopBar never fires.
  const didSyncUrl = React.useRef(false);
  React.useEffect(() => {
    if (!didSyncUrl.current) {
      didSyncUrl.current = true;
      if (!projectId && selectedId) {
        navigate(vesselRoute(selectedId), { replace: true });
      }
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Telefonda adres bir seferi söylüyorsa (bildirim, arama, sohbet bağlantısı) doğrudan ayrıntı açılır.
  const [mobileView, setMobileView] = React.useState<MobileView>(projectId ? "details" : "list");
  // Telefonda karta dokunmak geçmişe adım ekler (`mobileDetail`); Geri listeye döner, sayfadan çıkmaz.
  const firstLocation = React.useRef(location.key);
  React.useEffect(() => {
    if (!isMobile || location.key === firstLocation.current) return;
    setMobileView((location.state as { mobileDetail?: boolean } | null)?.mobileDetail ? "details" : "list");
  }, [isMobile, location.key, location.state]);

  // Look the selected project up in the UNFILTERED rawProjects so the
  // right panel + map keep working when the user lands here via an
  // EventsPanel / NotificationButton click — the deep-linked project
  // might be outside the current filter scope (different FY, different
  // status), and we don't want a blank right rail when the URL
  // explicitly asked for that project.
  const selected =
    rawProjects.find((p) => p.projectNo === selectedId) ?? null;

  // Sabit kimlik: `ProjectList` bunu kart başına bir geri çağırıma çeviriyor
  // ve `ProjectCard` memo'lu — her render'da yeni bir fonksiyon vermek 850
  // kartın tamamını yeniden çizdirirdi. `navigate` react-router tarafından
  // sabit tutulur, ayarlayıcılar zaten sabittir, geriye yalnızca `isMobile`
  // kalır ve o da ancak kırılma noktası geçilince değişir.
  const handleSelect = React.useCallback(
    (id: string) => {
      setSelectedId(id);
      navigate(vesselRoute(id), isMobile ? { state: { mobileDetail: true } } : { replace: true });
      if (isMobile) setMobileView("details");
    },
    // `setMobileView` de listede: React Compiler'ın çıkarımı onu bağımlılık
    // sayıyor ve liste ayrışınca bileşeni tamamen optimize etmeyi bırakıyor.
    // `useState` ayarlayıcısı olduğu için kimliği sabittir — listeye eklemek
    // geri çağırımın kimliğini değiştirmez, yalnızca iki tarafı aynı şeye
    // bakar hâle getirir.
    [navigate, isMobile, setMobileView],
  );

  // Filter trigger node — passed as a slot into ProjectList so it
  // renders in the list header next to the search input. Icon-only
  // trigger keeps the list header tight; the popover surface is the
  // same as Dashboard / Veri Yönetimi.
  const filterTrigger = (
    <>
    {/* Gemi planı kaynağı (ERP ↔ Power BI) — yalnız tam yöneticide çizilir. */}
    <VesselSourceToggle variant="classic" />
    <AdvancedFilter
      projects={rawProjects}
      filters={filters}
      onChange={setFilters}
      shipPlanDefault={PROJECTS_SHIP_PLAN_DEFAULT}
      // Page defaults to "all" period — match here so the active-
      // filter badge doesn't count the period chip as user-selected.
      periodDefault="all"
      resultCount={projects.length}
      totalCount={rawProjects.length}
      iconOnly
    />
    </>
  );

  // Segment quick-pick — the most common filter dimension for vessel
  // projects, surfaced as a compact pill between the search input
  // and the AdvancedFilter trigger so users don't have to open the
  // full popover to slice by segment.
  const accent = useBrandAccent();
  // Segment seçenekleri = mevcut filtrede (dönem, sefer durumu, grup,
  // şirket, vs.) görünen kayıtlardaki segmentler — TÜM segmentler değil.
  // Segment seçiminin KENDİSİ hariç tutulur (`segments: empty`), aksi
  // halde bir segment seçince diğerleri dropdown'dan kaybolurdu. Sonuç:
  // her ekip yalnızca scope'unda gerçekten projesi olan segmentleri
  // görür — perşembe toplantısında "boş segment" tıklamak yok.
  const segmentOptions = React.useMemo(() => {
    const scoped = applyProjectFilter(
      rawProjects,
      { ...filters, segments: new Set<string>() },
      now
    );
    return extractAvailableOptions(scoped).segments;
    // `now` her render'da yenilenir ama string-eşit stabil — `projects`
    // memosuyla aynı pattern.
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
      // Kutu YOK, yalnızca glif — ve kutunun taşıdığı renk artık gliften
      // okunuyor. Dolu bir rozet, bir metin kutusunun içinde başlığa ait bir
      // ağırlık taşıyordu; burada ikon bir etiket, düğme değil.
      //
      // `accent.solid` = `--brand-text`: paletin marka rengi ve temaya göre
      // yeniden tanımlanıyor (açıkta koyu, koyuda açık), yani kaldırdığımız
      // gradyanla aynı aileden ve iki temada da okunur.
      leadingIcon={
        <Layers
          className="size-4 shrink-0"
          strokeWidth={2.25}
          style={{ color: accent.solid }}
          aria-hidden
        />
      }
      // Ferah iç: px-3.5 + gap-2 (ikon↔placeholder nefes alır) + 14px
      // yazı (best-practice okunur boyut), search input ile aynı dil.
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

  // No projects cached yet — point the user at Data Management. Deliberately
  // placed AFTER every hook above: `isEmpty` flips to false as soon as the
  // async cache hydration lands, and an early return before the hooks would
  // change the hook count between two renders of the same component.
  if (isEmpty) {
    return <ProjectsEmptyState />;
  }

  // Kolon genişlikleri VIEWPORT'a değil KAPSAYICIYA bağlı (`@container`).
  //
  // Sohbet paneli bir KOLON, bindirme değil (bkz. ChatDock): açıldığı anda bu
  // sayfanın alanı 400-700px daralır ama pencere aynı kalır. Viewport eşikleri
  // o daralmayı görmüyordu, dolayısıyla ızgara sabit 364px + 400px dış
  // kolonları istemeye devam ediyordu; iki sabit iz alandan geniş kalınca
  // ızgara TAŞIYOR ve taşan kısım `overflow-hidden` sınırında kesiliyordu —
  // "sohbet, proje detaylarının üstüne binmiş" görüntüsü buydu. Ölçüldü:
  // 1609px pencere + 640px panel → alan 737px, ızgaranın istediği 788px,
  // 51px kesik. Aynı hata tablette de vardı (768px viewport → alan 520px,
  // ızgara 624px istiyor) ve orada hiç panel bile gerekmiyordu.
  //
  // Sıkışan ilk şey haritadır, çünkü orta kolon `1fr`dir. Bu yüzden üç kolon
  // ancak HARİTAYA GERÇEKTEN YER KALDIĞINDA kurulur; altındaki eşikte harita
  // düşer ve liste + detay tam genişliğini korur. 100px'lik bir harita şeridi
  // zaten kimseye bir şey anlatmıyordu.
  return (
    <div className="@container/vessels h-full">
      <div
        className={cn(
          "h-full grid gap-3",
          // En dar (küçük ekran + geniş panel): iki kolon, ikisi de oransal.
          // Sabit iz yok, yani bu kademede taşma MÜMKÜN DEĞİL.
          "grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]",
          // Liste tasarım genişliğine oturur, artan yer detaya gider.
          "@[700px]:grid-cols-[minmax(0,340px)_minmax(0,1fr)]",
          // Üç kolon. Eşikler viewport eşiklerinin kapsayıcı karşılığı:
          // 15rem kenar çubuğu + kenar boşlukları düşülmüş hâli.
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

        {/* Harita dar alanda `display:none` — ızgarada iz TUTMAZ (gizli bir
            öğe ızgara öğesi değildir), ama DOM'da kalır: unmount etmek
            maplibre örneğini, yüklenmiş döşemeleri ve kullanıcının kaydırdığı
            konumu her panel açılışında çöpe atardı. Yeniden görünürken
            maplibre'nin kendi `trackResize` gözlemcisi ölçüyü tazeler. */}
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
              ? // Aktif sekme MARKA gradyanı taşır: `bg-primary` paletten
                // bağımsız tek renkti ve kullanıcı hangi paleti seçerse
                // seçsin sekme aynı görünüyordu. Dashboard'daki birincil
                // düğmenin dili — palet değişince bununla birlikte döner.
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
