import * as React from "react";
import { useMsal } from "@azure/msal-react";
import { useLocale } from "@/hooks/useLocale";
import { filterProject } from "@/freight/components/dashboard/kpiBreakdowns";
import type { KpiId } from "@/freight/components/dashboard/KpiDetailDrawer";
import { useActualExpenseRollup } from "@/freight/hooks/useActualExpenseRollup";
import { useEmScopedProjects, useEmSegmentBudgetMap } from "@/freight/hooks/useEmSegmentScope";
import { useOverviewCardState } from "@/freight/hooks/useOverviewCardState";
import { usePendingPayments } from "@/freight/hooks/usePendingPayments";
import { useProjects } from "@/freight/hooks/useProjects";
import { useRealizedByMonth } from "@/freight/hooks/useRealizedByMonth";
import { useVesselDemurrage } from "@/freight/hooks/useVesselDemurrage";
import { useVesselDetention } from "@/freight/hooks/useVesselDetention";
import { findFyByKey, getCurrentFyKey, getFinancialYear } from "@/freight/lib/dashboard/financialPeriod";
import { periodWindow } from "@/freight/lib/dashboard/periods";
import type { Project } from "@/freight/lib/dataverse/entities";
import {
  applyProjectFilter,
  makeEmptyFilters,
  projectFilterCount,
  type ProjectFilterState,
} from "@/freight/lib/filters/projectFilters";
import { aggregatePipelineBuckets } from "@/freight/lib/selectors/aggregate";
import { aggregateRealizedPL } from "@/freight/lib/selectors/monthlyPL";
import { selectStage } from "@/freight/lib/selectors/project";
import {
  buildMonthDetail,
  buildRealizedPLTable,
  type RealizedPLMonthDetail,
  type RealizedPLMonthRow,
} from "@/freight/lib/selectors/realizedPLTable";

/**
 * E.M Bakış'ın VERİSİ ve sayfa durumu: süzgeç, proje kümesi, gerçekleşen K&Z, demuraj/detention,
 * ödeme bekleyenler, açık çekmece. Görünüm taşımaz. İki ekran aynı kancayı çağırır (Trade'in
 * E.M Bakış'ı ve tyroEnergy Overview): rakam tek yerde hesaplanır, ekranlar yalnız çizer.
 */

// Dashboard default = inclusive (all projects flow into KPIs unless
// the user explicitly toggles ship-plan-only). Vessel Projects uses
// the opposite default — both are passed to the unified filter via
// `makeEmptyFilters({ includeWithoutShipPlan })`.
export const DASHBOARD_SHIP_PLAN_DEFAULT = true;

// E.M Bakış (Emerging Markets) default lead trader — the page opens
// pre-filtered to this main trader's current-FY book.
const EM_DEFAULT_MAIN_TRADER = "TRD-FTB";
// …and only OPEN projects. Verified live: the tenant returns the
// mserp_status FormattedValue as "Open" (English) — NOT "Açık" — so the
// default must match that exact value or it would filter to nothing.
const EM_DEFAULT_STATUS = "Open";

export type EmOverviewModel = ReturnType<typeof useEmOverview>;

export function useEmOverview() {
  // Stable `now` reference for the lifetime of the page mount. Time-based
  // selectors (stage classification, period filters) all read this; freezing
  // it prevents downstream memos from invalidating on every render.
  const now = React.useMemo(() => new Date(), []);
  const { t, locale } = useLocale();
  const { accounts, instance } = useMsal();
  const account = accounts[0] ?? instance.getActiveAccount() ?? null;
  // Tam ad-soyad (sadece ad değil) — selamlama başlığında gösterilir.
  const fullName = account?.name?.trim() || null;
  const [filters, setFilters] = React.useState<ProjectFilterState>(() => {
    // E.M Bakış varsayılanları: mevcut finansal dönem (FY) + ana trader
    // TRD-FTB. Bu sayfa Emerging Markets KPI ekranı — açılışta doğrudan
    // güncel dönemin TRD-FTB portföyüne odaklanır; kullanıcı filtre
    // barından genişletebilir.
    const base = makeEmptyFilters({
      includeWithoutShipPlan: DASHBOARD_SHIP_PLAN_DEFAULT,
      period: "fy",
      // Arasa-Trabzon/Satınalma seferleri varsayılan HARİÇ (PBI gibi);
      // kullanıcı gelişmiş filtredeki checkbox ile dahil edebilir.
      includeArasaPurchase: false,
    });
    base.fyKey = getCurrentFyKey();
    base.mainTraders = new Set([EM_DEFAULT_MAIN_TRADER]);
    // Yalnızca açık projeler (kapalı/iptal hariç) — TRD-FTB'ye ek varsayılan.
    base.statuses = new Set([EM_DEFAULT_STATUS]);
    return base;
  });
  // Active KPI drawer — `null` when no tile is open. Each click on a
  // BentoGrid tile fires `onSelectKpi(id)` and we render the matching
  // breakdown component inside the shared KpiDetailDrawer chrome.
  const [drawerKpi, setDrawerKpi] = React.useState<KpiId | null>(null);
  const closeDrawer = React.useCallback(() => setDrawerKpi(null), []);

  // Drawer toolbar state (search query + sort flip). Resets every time
  // the user opens a different KPI so each drawer starts from a fresh
  // slate — sticky search across KPIs would be confusing.
  const [drawerQuery, setDrawerQuery] = React.useState("");
  // Yazılan değer input'a ANINDA gider; süzme ve sayım ertelenmiş değeri okur.
  // Aradaki fark şu: arama kutusu bu sayfanın en pahalı ağacını besliyor
  // (recharts kartları, animasyonlu sayılar ve 437 proje satırına kadar liste),
  // ve her harfte hepsi yeniden kuruluyordu. `useDeferredValue` ile tuş vuruşu
  // önce input'u günceller, ağır yeniden çizim bir sonraki boş kareye kayar —
  // sonuç aynı, yazma akıcı. Sabit Giderler sayfası aynı deseni kullanıyor.
  const deferredDrawerQuery = React.useDeferredValue(drawerQuery);
  const [drawerSortReversed, setDrawerSortReversed] = React.useState(false);
  React.useEffect(() => {
    setDrawerQuery("");
    setDrawerSortReversed(false);
  }, [drawerKpi]);

  // 🔒 Read-only — composes Project[] from cached Dataverse entities (real
  // mode) or returns mockProjects (mock mode). isEmpty cues the empty state
  // when the user hasn't run "Güncelle" yet.
  const { projects: rawProjects, isEmpty, fetchedAt } = useProjects();
  const allProjects = useEmScopedProjects(rawProjects);

  const projects = React.useMemo(
    // Arasa-Trabzon/Satınalma exclusion now lives in applyProjectFilter,
    // gated by the `includeArasaPurchase` toggle (default false here).
    () => applyProjectFilter(allProjects, filters, now),
    // `now` recomputed every render but stable string-equal so we leave it
    // out of deps to avoid a render thrash.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [allProjects, filters]
  );
  const totalAvailable = allProjects.length;
  const activeFilterCount = projectFilterCount(
    filters,
    DASHBOARD_SHIP_PLAN_DEFAULT
  );
  const totalProjects = projects.length;

  const buckets = React.useMemo(
    () => aggregatePipelineBuckets(projects, now),
    [projects, now]
  );
  const inTransit = buckets.inTransit;
  const loading = buckets.loading;
  const atDischarge = buckets.atDischarge;

  // Per-bucket project lists — fed to the greeting subtitle's hover
  // tooltips so the user can see which projects are in each pipeline
  // state without leaving the dashboard. Single pass over `projects`
  // grouping by their resolved stage; we DON'T memoize the result
  // separately because the upstream `projects` memo already gates
  // recomputation on filter changes.
  const pipelineLists = React.useMemo(() => {
    const lists = {
      loading: [] as Project[],
      inTransit: [] as Project[],
      atDischarge: [] as Project[],
    };
    for (const p of projects) {
      const stage = selectStage(p, now);
      if (stage === null) continue;
      if (stage === "loading" || stage === "at-loading-port")
        lists.loading.push(p);
      else if (stage === "in-transit") lists.inTransit.push(p);
      else if (stage === "at-discharge-port") lists.atDischarge.push(p);
    }
    return lists;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projects]);

  // ─── Realized-expense rollup (scoped to the filtered E.M set) ───
  // The global "Verileri Güncelle" already captures realized SALES
  // (salesActualUsd). The heavier, PBI-calibrated realized EXPENSE is
  // deliberately kept out of that chain (it'd slow the tenant-wide
  // refresh for everyone) — here it's computed scoped to exactly the
  // filtered projects, which is fast for the E.M subset.
  const rollup = useActualExpenseRollup();
  // Month-resolved realised sales + purchase (INVOICE-date buckets) — feeds
  // the SECOND "Fatura Tarihi" table (PBI LIVE_PL card = 174,5M for Aug).
  // The first table stays project-period (Realized Project List = ~117M).
  const realizedMonthly = useRealizedByMonth();

  const filteredProjids = React.useMemo(
    () => projects.map((p) => p.projectNo).filter(Boolean),
    [projects]
  );

  // True only when the cached rollup covers every filtered project; a
  // widened filter falls back to "uncovered" so realized bars are never
  // shown partial.
  const realizedCoversFilter = React.useMemo(() => {
    if (filteredProjids.length === 0) return false;
    const computed = new Set(rollup.computedProjids);
    return filteredProjids.every((id) => computed.has(id));
  }, [filteredProjids, rollup.computedProjids]);

  // Coverage for the invoice-date aggregate → gates the SECOND table.
  const monthlyCoversFilter = React.useMemo(() => {
    if (filteredProjids.length === 0) return false;
    const computed = new Set(realizedMonthly.computedProjids);
    return filteredProjids.every((id) => computed.has(id));
  }, [filteredProjids, realizedMonthly.computedProjids]);

  const realizedByMonthMap = monthlyCoversFilter
    ? realizedMonthly.byProjectMonth
    : undefined;

  // projectNo → Σ realized expense USD (from the rollup rows).
  const realizedExpenseByProject = React.useMemo(() => {
    const m = new Map<string, number>();
    for (const r of rollup.rows) {
      m.set(r.projectNo, (m.get(r.projectNo) ?? 0) + r.totalUsd);
    }
    return m;
  }, [rollup.rows]);

  // Realized headline P&L + margin for the Dönem Performansı card —
  // only meaningful once the rollup covers the filtered set.
  const realizedAgg = React.useMemo(
    () => aggregateRealizedPL(projects, realizedExpenseByProject),
    [projects, realizedExpenseByProject]
  );

  // FY the dashboard is scoped to — the period filter's fyKey, or the FY of
  // `now` when unset. Shared by the sparkline tile, the FY label, etc. so the
  // whole page reads one selected year (not the calendar-current one).
  const selectedFy = React.useMemo(
    () => (filters.fyKey && findFyByKey(filters.fyKey)) || getFinancialYear(now),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [filters.fyKey]
  );
  const fyShortLabel = selectedFy.label;

  // Auto-compute the realized series once per "coverage gap" (non-blocking):
  // estimated bars render immediately; realized fills in when the scoped
  // rollup completes.
  //
  // Guard design (learned the hard way): fire exactly ONCE each time
  // coverage is lost, and reset the latch the moment coverage returns OR
  // the filtered set changes. This recomputes after a data refresh wiped
  // the rollup cache (coverage flips back to false — see the
  // `computedProjids` note in useActualExpenseRollup) WITHOUT looping on a
  // failed fetch (a failure leaves coverage false but the latch stays set,
  // so we don't hammer the API).
  const didRequestRef = React.useRef(false);
  const lastSigRef = React.useRef("");
  React.useEffect(() => {
    const sig = [...filteredProjids].sort().join("|");
    if (lastSigRef.current !== sig) {
      lastSigRef.current = sig;
      didRequestRef.current = false; // new set → allow one fetch
    }
    if (realizedCoversFilter) {
      didRequestRef.current = false; // covered → re-arm for the next gap
      return;
    }
    if (filteredProjids.length === 0 || rollup.isFetching) return;
    if (didRequestRef.current) return; // already attempted this gap
    didRequestRef.current = true;
    rollup.refresh(filteredProjids);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filteredProjids, realizedCoversFilter, rollup.isFetching]);

  const handleRealizedRefresh = React.useCallback(() => {
    if (!rollup.isFetching) {
      didRequestRef.current = true;
      rollup.refresh(filteredProjids);
    }
    // Also refresh the invoice-date aggregate (second table).
    if (!realizedMonthly.isFetching) {
      realizedMonthly.refresh(filteredProjids);
    }
  }, [rollup, realizedMonthly, filteredProjids]);

  // Auto-fetch the invoice-date aggregate once per coverage gap (same
  // latch pattern as the expense rollup above).
  const didRequestMonthlyRef = React.useRef(false);
  const lastMonthlySigRef = React.useRef("");
  React.useEffect(() => {
    const sig = [...filteredProjids].sort().join("|");
    if (lastMonthlySigRef.current !== sig) {
      lastMonthlySigRef.current = sig;
      didRequestMonthlyRef.current = false;
    }
    if (monthlyCoversFilter) {
      didRequestMonthlyRef.current = false;
      return;
    }
    if (filteredProjids.length === 0 || realizedMonthly.isFetching) return;
    if (didRequestMonthlyRef.current) return;
    didRequestMonthlyRef.current = true;
    realizedMonthly.refresh(filteredProjids);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filteredProjids, monthlyCoversFilter, realizedMonthly.isFetching]);

  // Realized × Projected P&L monthly table (BI replica) — segment×month
  // budget from the dedicated cache, everything else from the same
  // selectors the chart/card use.
  const budgetMap = useEmSegmentBudgetMap();
  // Invoice-date tablosu — realised INVOICE DATE'e göre kovalanır (PBI
  // "Live Realized" ekseni). BI export'u olmayan FY'lerde birincil tablo
  // olarak (fallback) kullanılır. (Eski proje-dönem tablosu kaldırıldı.)
  const realizedTableInvoice = React.useMemo(
    () =>
      buildRealizedPLTable(
        projects,
        realizedExpenseByProject,
        budgetMap,
        now,
        (filters.fyKey && findFyByKey(filters.fyKey)) || getFinancialYear(now),
        t("dash.rpl.total"),
        filters.segments,
        realizedByMonthMap
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      projects,
      realizedExpenseByProject,
      budgetMap,
      filters.fyKey,
      filters.segments,
      realizedByMonthMap,
      t,
    ]
  );
  // Genel Bakış'tan kopyalanan "Ödeme Bekleyen Gemiler" kartı — aynı
  // selektör, filtrelenmiş proje setiyle (E.M Bakış'ın sağ rayında).
  // Global financial alert — sourced from the raw ship cache, page-filter-
  // and scope-independent, but scoped to TRD-FTB (see usePendingPayments) —
  // which happens to match this page's own E.M/TRD-FTB scope already.
  const pending = usePendingPayments();
  // ⚠️ Demuraj kartı, kardeşinin AKSİNE sayfanın DÖNEM filtresini izler
  // (istek üzerine): kart "bu dönemde hangi seferde ne kadar demuraj
  // ödendi" sorusunu cevaplıyor ve dönem seçicisi o sorunun bir parçası.
  //
  // ⚠️ **DÖNEM GİDERİN TARİHİNE UYGULANIR, PROJENİN OPERASYON PERİYODUNA
  // DEĞİL** (bkz. docs/features/em-bakis-demuraj.md). Demuraj sefer bittikten AYLAR sonra
  // faturalanıyor; projenin dönemine bakan bir kurgu o gideri yanlış
  // döneme, bazen hiçbir döneme yazıyordu. Bu yüzden karta proje LİSTESİ
  // değil TARİH PENCERESİ geçiliyor — bir proje listesi, terk edilen
  // kuralın ta kendisiydi.
  //
  // ⚠️ Pencere `periodWindow` ile üretiliyor, yani sınırlar sayfanın
  // öteki kartlarıyla AYNI; ayrışsalardı aynı çip iki kartta iki farklı
  // dönem anlatırdı.
  const demurragePeriod = React.useMemo(
    () => periodWindow(filters.period, filters.fyKey, now),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [filters.period, filters.fyKey]
  );
  const demurrage = useVesselDemurrage(demurragePeriod);
  // Detention aynı pencereyi alır — iki sekme aynı dönemi anlatmak zorunda.
  const detention = useVesselDetention(demurragePeriod);

  // 🔍 `?demurrageAudit=1` — demurajın hangi hesaplarda ve hangi yazımlarla
  // geçtiğini KONSOLA basan tek seferlik denetim (`demurrageAudit.ts`).
  // Ekranda hiçbir şey değiştirmez. Tembel: adres parametresi yoksa modül
  // hiç inmez, yani giriş paketine binmiyor.
  React.useEffect(() => {
    if (typeof window === "undefined") return;
    if (!new URLSearchParams(window.location.search).has("demurrageAudit")) {
      return;
    }
    let cancelled = false;
    void (async () => {
      const [audit, dv] = await Promise.all([
        import("@/freight/lib/dataverse/demurrageAudit"),
        import("@/freight/lib/dataverse"),
      ]);
      if (cancelled) return;
      await audit.runDemurrageAudit(dv.getDataverseClient());
    })().catch((err) => console.warn("[demurrageAudit] düştü:", err));
    return () => {
      cancelled = true;
    };
  }, []);
  const overviewCards = useOverviewCardState();

  const [detailMonth, setDetailMonth] =
    React.useState<RealizedPLMonthDetail | null>(null);
  // Invoice-date drill-down — realised split by invoice month (projects
  // invoiced in the clicked month). Fed by both the primary Invoice-date
  // table (fallback) and the secondary one.
  const openMonthDetailInvoice = React.useCallback(
    (row: RealizedPLMonthRow) => {
      setDetailMonth(
        buildMonthDetail(
          projects,
          row.monthKey,
          row.monthLabel,
          realizedExpenseByProject,
          budgetMap,
          filters.segments,
          realizedByMonthMap
        )
      );
    },
    [projects, realizedExpenseByProject, budgetMap, filters.segments, realizedByMonthMap]
  );


  // Approximate "rows visible after search" — counts projects passing
  // the toolbar's free-text query. Matches the per-breakdown filter so
  // the toolbar's `12/437` counter is honest. Specific breakdowns may
  // drop additional rows (no expense, no transit dates) but the search
  // count is what users care about most when typing.
  const visibleDrawerCount = React.useMemo(() => {
    if (!drawerKpi) return 0;
    if (!deferredDrawerQuery.trim()) return projects.length;
    let n = 0;
    for (const p of projects) if (filterProject(p, deferredDrawerQuery)) n++;
    return n;
  }, [projects, deferredDrawerQuery, drawerKpi]);

  const greeting = t(getGreetingKey());
  const lastSyncLabel = fetchedAt ? formatSyncTime(fetchedAt) : null;

  // Subtitle scope label — reflects the active period filter selection
  // so "X dönem içinde Y proje izleniyor" stays accurate when the user
  // flips between FY / quarterly / all-time. Returns two pieces: a
  // bold-rendered scope name (e.g. "25-26" or "Son 90 gün") and the
  // joining preposition that comes after it ("finansal döneminde",
  // "izleme penceresinde", "tüm zamanlarda").
  const periodScope = React.useMemo<{ label: string; preposition: string }>(() => {
    switch (filters.period) {
      case "fy": {
        const fy =
          (filters.fyKey && findFyByKey(filters.fyKey)) ||
          getFinancialYear(now);
        return {
          label: fy.fullLabel.replace(/^FY\s*/, ""),
          preposition: t("dash.period.fyPreposition"),
        };
      }
      case "monthly":
        return { label: t("dash.period.last30"), preposition: t("dash.period.within") };
      case "quarterly":
        return { label: t("dash.period.last90"), preposition: t("dash.period.within") };
      case "yearly":
        return { label: t("dash.period.last1y"), preposition: t("dash.period.within") };
      case "all":
      default:
        return { label: t("dash.period.allTime"), preposition: t("dash.period.allScope") };
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters.period, filters.fyKey, now, t]);

  return {
    now, locale, fullName, filters, setFilters,
    drawerKpi, setDrawerKpi, closeDrawer, drawerQuery, setDrawerQuery, deferredDrawerQuery,
    drawerSortReversed, setDrawerSortReversed, visibleDrawerCount,
    isEmpty, allProjects, projects, totalAvailable, activeFilterCount, totalProjects,
    inTransit, loading, atDischarge, pipelineLists,
    rollup, realizedMonthly, realizedCoversFilter, monthlyCoversFilter, realizedExpenseByProject,
    realizedAgg, realizedTableInvoice, handleRealizedRefresh,
    selectedFy, fyShortLabel, periodScope, demurragePeriod,
    pending, demurrage, detention, overviewCards,
    detailMonth, setDetailMonth, openMonthDetailInvoice,
    greeting, lastSyncLabel,
  };
}

/** Returns the greeting i18n key for the current hour. */
function getGreetingKey(): string {
  const h = new Date().getHours();
  if (h < 5) return "dash.greeting.night";
  if (h < 12) return "dash.greeting.morning";
  if (h < 18) return "dash.greeting.day";
  return "dash.greeting.evening";
}

/** Compact "saat:dakika" if today, otherwise "dd.MM HH:mm". Used for the
 *  greeting subtitle's last-sync footnote — dense, scannable. */
function formatSyncTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const now = new Date();
  const sameDay =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  if (sameDay) return `${hh}:${mm}`;
  const dd = String(d.getDate()).padStart(2, "0");
  const mo = String(d.getMonth() + 1).padStart(2, "0");
  return `${dd}.${mo} ${hh}:${mm}`;
}
