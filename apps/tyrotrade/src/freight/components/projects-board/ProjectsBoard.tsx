import * as React from "react";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { HugeiconsIcon } from "@hugeicons/react";
import ArrowExpand01Icon from "@hugeicons/core-free-icons/ArrowExpand01Icon";
import ArrowShrink01Icon from "@hugeicons/core-free-icons/ArrowShrink01Icon";
import Cancel01Icon from "@hugeicons/core-free-icons/Cancel01Icon";
import Search01Icon from "@hugeicons/core-free-icons/Search01Icon";
import { AdvancedFilter } from "@/freight/components/filters/AdvancedFilter";
import { ActiveFilterChips } from "@/freight/components/filters/ActiveFilterChips";
import { ExcelExportButton } from "@/freight/components/data-management/ExcelExportButton";
import { RefreshAllButton } from "@/freight/components/data-management/RefreshAllButton";
import type { SortState } from "@/freight/components/data-management/EntityRowsTable";
import type { TabItem } from "@/freight/components/data-management/TabStrip";
import type { ChildTabKey, DetailSource } from "@/freight/components/data-management/detailTabs";
import type { ExcelSheetSpec } from "@/freight/lib/export/excelExport";
import type { ProjectFilterState } from "@/freight/lib/filters/projectFilters";
import type { Project } from "@/freight/lib/dataverse/entities";
import "@/nonagro/vessels/evo.css";
import "./pjs.css";
import {
  currentMonth,
  groupBySegment,
  lensTest,
  navOrder,
  PAGE_SIZES,
  pageOf,
  pageRange,
  paginate,
  plannedProjects,
  segmentTest,
  stripParts,
  summarize,
  type Lens,
  type Row,
} from "./model";
import { GroupedTable } from "./GroupedTable";
import { Pager } from "./Pager";
import { ProjectSheet } from "./ProjectSheet";
import { PjsNote, PjsSummary } from "./SummaryCard";
import { usePjsLocale } from "./strings";
import { segmentName, toneOf } from "./tone";

export interface ProjectsBoardProps {
  datasets: TabItem[];
  dataset: string;
  onDataset: (key: string) => void;
  /** Alt projeler ve Bütçe kümelerinin gövdesi (eski ekranınkiyle aynı panel). */
  otherView: React.ReactNode;
  search: string;
  onSearch: (v: string) => void;
  filter: { projects: Project[]; filters: ProjectFilterState; onChange: (f: ProjectFilterState) => void };
  excelSheets: () => ExcelSheetSpec[];
  refreshSteps: Array<{ label: string; refetch: () => Promise<void> }>;
  /** Süzgeç, arama ve sıralama uygulanmış ham proje satırları. */
  rows: Row[];
  total: number;
  fetchedAt: string | null;
  isFetching: boolean;
  error: Error | null;
  shipRows: Row[];
  sort: SortState | null;
  onSort: (s: SortState) => void;
  selected: Row | null;
  onSelect: (id: string | null) => void;
  tab: ChildTabKey;
  onTab: (k: ChildTabKey) => void;
  sources: Record<ChildTabKey, DetailSource>;
  subCount: number;
}

/**
 * Projeler, yeni tasarım (Energy dili): başlık, özet kartı, proje notu, araç satırı, segmente göre
 * gruplu tablo ve sağdan açılan çekmece. Veri, süzgeç ve alt sekmelerin kaynağı eski ekranla aynı
 * (`DataManagementPage`); burada yalnız çizim ve mercek durumu var. Bkz. docs/features/freight.md.
 */
export function ProjectsBoard(p: ProjectsBoardProps) {
  const { t, locale } = usePjsLocale();
  const phone = useMediaQuery("(max-width: 639.98px)");
  // Excel ve Yenile telefonda arama satırında, filtrenin yanında: başlıkta kendi satırlarına düşüp
  // boşa yer kaplıyorlardı. Geniş ekranda başlıkta kalır.
  const dataActions = (
    <>
      <ExcelExportButton variant="quiet" sheets={p.excelSheets} />
      <RefreshAllButton steps={p.refreshSteps} />
    </>
  );
  const [seg, setSeg] = React.useState<string | null>(null);
  const [lens, setLens] = React.useState<Lens | null>(null);
  const [collapsed, setCollapsed] = React.useState<ReadonlySet<string>>(() => new Set());
  const [page, setPage] = React.useState(0);
  const [size, setSize] = React.useState<number>(PAGE_SIZES[0]);

  const ctx = React.useMemo(() => ({ month: currentMonth(), planned: plannedProjects(p.shipRows) }), [p.shipRows]);
  const summary = React.useMemo(() => summarize(p.rows, ctx), [p.rows, ctx]);
  const strip = React.useMemo(() => stripParts(summary.segments), [summary.segments]);
  const tones = React.useMemo(() => new Map(strip.map((s, i) => [s.key, toneOf(s.key, i)])), [strip]);
  const shown = React.useMemo(() => {
    const bySeg = seg ? segmentTest(seg, strip) : null;
    const byLens = lens ? lensTest(lens, ctx) : null;
    return p.rows.filter((r) => (!bySeg || bySeg(r)) && (!byLens || byLens(r)));
  }, [p.rows, seg, strip, lens, ctx]);
  const groups = React.useMemo(() => groupBySegment(shown), [shown]);
  const allClosed = groups.length > 0 && groups.every((g) => collapsed.has(g.key));
  const pages = React.useMemo(() => paginate(groups, collapsed, size), [groups, collapsed, size]);
  const order = React.useMemo(() => navOrder(groups, collapsed), [groups, collapsed]);
  const pageIdx = Math.min(page, pages.length - 1);
  const [from, to] = pageRange(pages, pageIdx);
  // Süzgeç değişince gruplar açılır (kapalı grup bulunan projeyi saklamasın) ve ilk sayfaya dönülür.
  const reopen = () => {
    setCollapsed(new Set());
    setPage(0);
  };
  const select = (id: string | null) => {
    if (id) setPage(pageOf(pages, id) ?? pageIdx);
    p.onSelect(id);
  };

  const fmtLocale = locale === "tr" ? "tr-TR" : "en-GB";
  const monthLabel = new Intl.DateTimeFormat(fmtLocale, { month: "long", year: "numeric" }).format(new Date());
  const fresh = p.fetchedAt
    ? new Intl.DateTimeFormat(fmtLocale, { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }).format(new Date(p.fetchedAt))
    : null;
  const onSeg = (k: string | null) => {
    reopen();
    setSeg(k !== null && seg === k ? null : k);
  };
  const onLens = (l: Lens | null) => {
    reopen();
    setLens(l !== null && lens === l ? null : l);
  };
  const onToggleGroup = (key: string) => {
    const next = new Set(collapsed);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    setCollapsed(next);
    setPage(pageIdx);
  };
  const isProjects = p.dataset === "projects";

  return (
    <div className="evo">
      <header className="evo-head">
        <div className="evo-title">
          <div className="evo-title-row">
            <h1>{t("nav.data")}</h1>
          </div>
          <p className="evo-subline">
            {[t("pjs.subline", { n: p.total, k: summary.segments.length }), fresh ? t("pjs.updated", { time: fresh }) : ""]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>
        <div className="evo-actions">
          <div className="evo-seg pjs-dataset" role="group" aria-label={t("pjs.dataset")}>
            {p.datasets.map((d) => (
              <button key={d.key} type="button" aria-pressed={p.dataset === d.key} onClick={() => p.onDataset(d.key)}>
                {d.label}
                {d.count != null && <span className="pjs-seg-n">{d.count}</span>}
              </button>
            ))}
          </div>
          {!phone && dataActions}
        </div>
      </header>

      {isProjects && p.rows.length > 0 && (
        <>
          <PjsSummary
            s={summary}
            strip={strip}
            seg={seg}
            onSeg={onSeg}
            lens={lens}
            onLens={onLens}
            monthLabel={monthLabel}
            subCount={p.subCount}
            onSub={() => p.onDataset("sub-projects")}
          />
          <PjsNote s={summary} lens={lens} onShow={() => onLens("noShip")} />
        </>
      )}

      <div className="pjs-tools">
        <label className="evo-search">
          <HugeiconsIcon icon={Search01Icon} size={15} strokeWidth={2} aria-hidden />
          <input value={p.search} onChange={(e) => {
              reopen();
              p.onSearch(e.target.value);
            }} placeholder={t(phone ? "pjs.searchShort" : "pjs.search")} aria-label={t("pjs.search")} />
          {p.search && (
            <button
              type="button"
              onClick={() => {
                reopen();
                p.onSearch("");
              }}
              aria-label={t("pjs.searchClear")}
              title={t("pjs.searchClear")}
            >
              <HugeiconsIcon icon={Cancel01Icon} size={12} strokeWidth={2.2} />
            </button>
          )}
        </label>
        <AdvancedFilter
          projects={p.filter.projects}
          filters={p.filter.filters}
          onChange={(f) => {
            reopen();
            p.filter.onChange(f);
          }}
          shipPlanDefault
          periodDefault="all"
          resultCount={p.rows.length}
          totalCount={p.total}
          iconOnly
          className="evo-filter"
        />
        {phone && dataActions}
        <ActiveFilterChips
          filters={p.filter.filters}
          onChange={(f) => {
            reopen();
            p.filter.onChange(f);
          }}
          periodDefault="all"
        />
        {isProjects && seg !== null && (
          <span className="evo-lens">
            {segmentName(seg, t)}
            <button type="button" onClick={() => onSeg(null)} aria-label={t("pjs.lens.clear")} title={t("pjs.lens.clear")}>
              <HugeiconsIcon icon={Cancel01Icon} size={10} strokeWidth={2.4} />
            </button>
          </span>
        )}
        {isProjects && lens !== null && (
          <span className="evo-lens">
            {t(`pjs.lens.${lens}`)}
            <button type="button" onClick={() => onLens(null)} aria-label={t("pjs.lens.clear")} title={t("pjs.lens.clear")}>
              <HugeiconsIcon icon={Cancel01Icon} size={10} strokeWidth={2.4} />
            </button>
          </span>
        )}
      </div>

      {!isProjects && <div className="pjs-other">{p.otherView}</div>}

      {isProjects && p.error && <div className="pjs-error" role="alert">{t("pjs.error", { msg: p.error.message })}</div>}

      {isProjects && !p.error && (
        <section className="evo-card pjs-card" aria-label={t("nav.data")}>
          {shown.length > 0 ? (
            <>
              <div className="pjs-cardhead">
                <span>{t("pjs.cardCount", { shown: shown.length, total: p.total, k: groups.length })}</span>
                <span className="keys">
                  {t("pjs.keys")} <kbd className="pjs-kbd">↑</kbd>
                  <kbd className="pjs-kbd">↓</kbd>
                </span>
                {/* Telefonda yalnız ikon: sayı ve düğme tek satıra sığsın; adı düğmenin adında. */}
                <button
                  type="button"
                  className="evo-btn"
                  data-icon={phone ? "" : undefined}
                  aria-label={phone ? t(allClosed ? "pjs.expandAll" : "pjs.collapseAll") : undefined}
                  title={phone ? t(allClosed ? "pjs.expandAll" : "pjs.collapseAll") : undefined}
                  onClick={() => {
                    setCollapsed(allClosed ? new Set() : new Set(groups.map((g) => g.key)));
                    setPage(0);
                  }}
                >
                  <HugeiconsIcon icon={allClosed ? ArrowExpand01Icon : ArrowShrink01Icon} size={phone ? 16 : 14} strokeWidth={1.8} />
                  {!phone && t(allClosed ? "pjs.expandAll" : "pjs.collapseAll")}
                </button>
              </div>
              <GroupedTable
                page={pages[pageIdx] ?? []}
                order={order}
                tones={tones}
                collapsed={collapsed}
                onToggle={onToggleGroup}
                selectedId={p.selected ? String(p.selected["mserp_projid"] ?? "") : null}
                onSelect={select}
                sort={p.sort}
                onSort={(next) => {
                  setPage(0);
                  p.onSort(next);
                }}
              />
              {order.length > PAGE_SIZES[0] && (
                <Pager
                  page={pageIdx}
                  pages={pages.length}
                  from={from}
                  to={to}
                  total={order.length}
                  size={size}
                  onPage={setPage}
                  onSize={(n) => {
                    setSize(n);
                    setPage(0);
                  }}
                />
              )}
            </>
          ) : (
            <div className="pjs-empty" role="status">
              {p.isFetching && p.total === 0 ? (
                <span className="pjs-spin" aria-hidden="true" />
              ) : null}
              <b>
                {p.isFetching && p.total === 0
                  ? t("dm.loading")
                  : p.total === 0 && !p.fetchedAt
                    ? t("dm.empty.notFetched")
                    : p.rows.length > 0
                      ? t("pjs.empty.lens")
                      : t("dm.empty.noProjectMatch")}
              </b>
            </div>
          )}
        </section>
      )}

      <ProjectSheet
        project={isProjects ? p.selected : null}
        tab={p.tab}
        onTab={p.onTab}
        sources={p.sources}
        onClose={() => p.onSelect(null)}
      />
    </div>
  );
}
