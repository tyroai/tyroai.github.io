import * as React from "react";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { HugeiconsIcon } from "@hugeicons/react";
import Cancel01Icon from "@hugeicons/core-free-icons/Cancel01Icon";
import Search01Icon from "@hugeicons/core-free-icons/Search01Icon";
import { GlassPanel } from "@/freight/components/glass/GlassPanel";
import { useBrandAccent } from "@/freight/hooks/useBrandAccent";
import { cn } from "@/lib/utils";
import {
  EntityRowsTable,
  sortRows,
  type SortState,
} from "@/freight/components/data-management/EntityRowsTable";
import { useLocale } from "@/hooks/useLocale";
import { BUDGET_COLUMNS } from "@/freight/lib/dataverse/columnOrder";
import { getNumberLocale } from "@/lib/numberLocale";

/**
 * Projeler sayfasının (`DataManagementPage`) parçaları: Bütçe kümesinin paneli, önbellek şeridi
 * ve arama kutusu. Eski ve yeni tasarım aynı parçaları kullanır.
 */
/* ─────────── Sub-views ─────────── */

export function BudgetsMaster({
  query,
  filteredRows,
  filterSegment,
  selectedProjectName,
  selectedProjId,
  onClearFilter,
}: {
  /** Shape-compatible subset of the segment-budget on-demand hook
   *  (`useSegmentBudget`) — only the fields the cache banner reads.
   *  Loosely typed so a future hook refactor doesn't ripple here. */
  query: {
    rows: Record<string, unknown>[];
    isFetching: boolean;
    fetchedAt: string | null;
    error: string | null;
    totalCount?: number;
  };
  /** Already-filtered rows from page (matches the tab-badge count). */
  filteredRows: Record<string, unknown>[];
  /** Selected project's segment — non-empty when filter is active. */
  filterSegment: string | null;
  selectedProjectName?: string | null;
  selectedProjId: string | null;
  onClearFilter: () => void;
}) {
  const { t } = useLocale();
  // Distinguish: filter active (segment non-empty) vs. project picked but segment blank
  const projectSelected = !!selectedProjId;
  const filterActive = projectSelected && !!filterSegment && filterSegment.length > 0;

  // Default sort: mserp_year desc (newest budget periods first)
  const [budgetSort, setBudgetSort] = React.useState<SortState | null>({
    field: "mserp_year",
    direction: "desc",
  });
  const sortedRows = React.useMemo(
    () => sortRows(filteredRows, budgetSort),
    [filteredRows, budgetSort]
  );

  return (
    <GlassPanel tone="default" className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl">
      <CacheBanner
        fetchedAt={query.fetchedAt}
        isFetching={query.isFetching}
        // useSegmentBudget doesn't surface a row-count-during-load
        // counter (the entity is small enough that the toast just shows
        // "Yükleniyor…"); pass null and CacheBanner will collapse the
        // loaded-N badge.
        loaded={null}
        count={filteredRows.length}
        totalCount={
          query.rows.length !== filteredRows.length
            ? query.rows.length
            : query.totalCount
        }
        error={query.error ? new Error(query.error) : null}
      />
      {projectSelected && (
        <div className="px-4 py-2 bg-foreground/[0.025] border-b border-foreground/[0.04] flex items-center gap-2 text-[0.6875rem] flex-wrap">
          {filterActive ? (
            <>
              <span className="text-muted-foreground">
                {t("dm.budget.segmentFilter")}
              </span>
              <code className="font-mono font-semibold text-foreground">
                {filterSegment}
              </code>
            </>
          ) : (
            <>
              <span className="text-warning font-medium">
                {t("dm.budget.segmentEmpty")}
              </span>
            </>
          )}
          {selectedProjectName && (
            <span className="text-muted-foreground truncate min-w-0">
              · {selectedProjectName}
            </span>
          )}
          <button
            type="button"
            onClick={onClearFilter}
            className="ml-auto h-6 px-2 rounded-md text-[0.65625rem] font-medium text-muted-foreground hover:text-foreground hover:bg-foreground/[0.06] transition-colors shrink-0"
          >
            {t("dm.budget.clearSelection")}
          </button>
        </div>
      )}
      <EntityRowsTable
        rows={sortedRows}
                columnOrderId="budget"
        // Explicit columns → hide cached itemid/accountnum/namealias/custname/
        // primaryfield/entityid fields right away, even before re-fetching.
        columns={[...BUDGET_COLUMNS]}
        sort={budgetSort}
        onSortChange={setBudgetSort}
        emptyText={
          query.rows.length === 0
            ? t("dm.empty.notFetched")
            : filterActive
            ? t("dm.budget.emptyForSegment").replace(
                "{segment}",
                String(filterSegment)
              )
            : t("dm.empty.default")
        }
        fill
      />
    </GlassPanel>
  );
}

export function CacheBanner({
  fetchedAt,
  isFetching,
  loaded,
  count,
  totalCount,
  error,
}: {
  fetchedAt: string | null;
  isFetching: boolean;
  loaded: number | null;
  count: number;
  totalCount?: number;
  error: Error | null;
}) {
  const { t } = useLocale();
  if (error) {
    return (
      <div className="px-4 py-2.5 border-b border-destructive/25 bg-destructive/[0.08] text-destructive text-[0.71875rem]">
        {t("dm.banner.error")} {error.message}
      </div>
    );
  }
  if (!fetchedAt && !isFetching) return null;
  const ago = fetchedAt ? humanAgo(new Date(fetchedAt), t) : null;
  return (
    // 10.5px soluk gri okunmuyordu (kullanıcı bildirdi). Sabit Giderler'in
    // durum şeridiyle aynı ölçüye çıkıldı: 12px gövde, rakamlar mürekkep
    // renginde ve yarım punto büyük — göz önce SAYIYI bulsun, etiketi sonra.
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 border-b border-foreground/[0.06] px-3.5 py-2.5 text-[0.75rem] text-muted-foreground">
      <span
        className={cn(
          "size-1.5 shrink-0 rounded-full",
          isFetching ? "animate-pulse bg-warning" : "bg-success"
        )}
      />
      {isFetching ? (
        loaded !== null ? (
          <span>
            {t("dm.banner.loadingWithCount")}{" "}
            <span className="text-[0.78125rem] font-semibold tabular-nums text-foreground">
              {loaded.toLocaleString(getNumberLocale())}
            </span>{" "}
            {t("dm.banner.records")}
          </span>
        ) : (
          <span>{t("dm.banner.connecting")}</span>
        )
      ) : (
        <>
          <span>
            {t("dm.banner.lastUpdate")}{" "}
            <span className="font-semibold text-foreground">{ago}</span>
          </span>
          <span aria-hidden className="text-muted-foreground/40">
            ·
          </span>
          <span>
            <span className="text-[0.78125rem] font-semibold tabular-nums text-foreground">
              {count.toLocaleString(getNumberLocale())}
            </span>
            {totalCount !== undefined && totalCount > count && (
              <span className="tabular-nums"> / {totalCount.toLocaleString(getNumberLocale())}</span>
            )}{" "}
            {t("dm.banner.records")}
          </span>
        </>
      )}
    </div>
  );
}

function humanAgo(d: Date, t: (key: string) => string): string {
  const diffMs = Date.now() - d.getTime();
  const sec = Math.floor(diffMs / 1000);
  if (sec < 60) return t("dm.ago.now");
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min} ${t("dm.ago.minutes")}`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr} ${t("dm.ago.hours")}`;
  const day = Math.floor(hr / 24);
  if (day < 7) return `${day} ${t("dm.ago.days")}`;
  return d.toLocaleDateString("tr-TR");
}

/**
 * Free-text search input for the Veri Yönetimi top bar — sits to
 * the LEFT of the AdvancedFilter trigger and filters BOTH the
 * projects master table AND the ship-plan child rows by matching
 * the query against every column value (case-insensitive
 * substring). Composes with the AdvancedFilter chip-based narrowing
 * (filter narrows by dimension; search narrows by substring).
 *
 * Style mirrors the ProjectList search pill — rounded-full, accent
 * search icon on the left, X-clear on the right, soft drop shadow
 * + inset highlight for the glassy disc look. Capped at 280px so
 * the toolbar stays compact alongside the filter pill +
 * RefreshAllButton.
 */
export function DataInspectorSearch({
  value,
  onChange,
}: {
  value: string;
  onChange: (v: string) => void;
}) {
  const { t } = useLocale();
  const phone = useMediaQuery("(max-width: 639.98px)");
  const accent = useBrandAccent();
  return (
    // Mobilde ESNER (`flex-1 min-w-0`): `shrink-0` + 280px tavanı, yanındaki
    // üç düğmeyi 390px'te alt satıra itiyordu. Masaüstünde eski davranış.
    <div className="relative w-full min-w-0 flex-1 sm:max-w-[17.5rem] sm:shrink-0 sm:flex-none sm:min-w-[11.25rem]">
      <HugeiconsIcon
        icon={Search01Icon}
        size={15}
        strokeWidth={2.25}
        className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none z-[1]"
        style={{ color: accent.solid }}
      />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={t(phone ? "dm.search.short" : "dm.search.placeholder")}
        aria-label={t("dm.search.aria")}
        className={cn(
          "w-full h-9 pl-9 pr-7 rounded-full text-[0.8125rem] outline-none",
          "bg-[color-mix(in_oklab,var(--card)_85%,transparent)] backdrop-blur-xl backdrop-saturate-150",
          "ring-1 ring-foreground/15 hover:ring-foreground/30 focus:ring-2 focus:ring-ring",
          "text-foreground placeholder:text-muted-foreground/70 transition-shadow"
        )}
        style={{
          boxShadow:
            "0 4px 12px -4px color-mix(in oklab, var(--foreground) 18%, transparent), inset 0 1px 0 0 var(--spec-highlight)",
        }}
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label={t("dm.search.clear")}
          className="absolute right-2 top-1/2 -translate-y-1/2 size-5 grid place-items-center rounded-md text-muted-foreground hover:text-foreground hover:bg-foreground/[0.06] z-[1]"
        >
          <HugeiconsIcon icon={Cancel01Icon} size={11} strokeWidth={2.5} />
        </button>
      )}
    </div>
  );
}
