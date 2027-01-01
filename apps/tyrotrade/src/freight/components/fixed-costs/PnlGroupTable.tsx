import * as React from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import type { IconSvgElement } from "@hugeicons/react";
import Alert02Icon from "@hugeicons/core-free-icons/Alert02Icon";
import ArrowUpRight01Icon from "@hugeicons/core-free-icons/ArrowUpRight01Icon";
import BalanceScaleIcon from "@hugeicons/core-free-icons/BalanceScaleIcon";
import Calculator01Icon from "@hugeicons/core-free-icons/Calculator01Icon";
import InformationCircleIcon from "@hugeicons/core-free-icons/InformationCircleIcon";
import CalendarCheckIn01Icon from "@hugeicons/core-free-icons/CalendarCheckIn01Icon";
import PercentCircleIcon from "@hugeicons/core-free-icons/PercentCircleIcon";
import TargetDollarIcon from "@hugeicons/core-free-icons/TargetDollarIcon";
import { ChevronDown, ChevronUp, ChevronsUpDown, TrendingDown, TrendingUp } from "@/freight/icons";
import { useIsMobile } from "@/hooks/use-mobile";
import { MobileTotalBar } from "@/freight/components/common/MobileTotalBar";
import { useHorizontalOverflow } from "@/freight/components/fixed-costs/useHorizontalOverflow";
import {
  useGroupedHeader,
  sortSiblings,
  type GroupSort,
  type GroupedColumn,
} from "@/freight/components/fixed-costs/groupedColumns";
import { CellContextMenuHost } from "@/freight/components/fixed-costs/FixedCostsTable";
import { FixedCostCellAsk, type CellAskTarget } from "@/freight/components/fixed-costs/FixedCostCellAsk";
import { RichTooltip } from "@/freight/components/common/RichTooltip";
import { CenterChip } from "@/freight/components/fixed-costs/CenterChip";
import { groupByParent } from "@/freight/data/costCenterGroups";
import { formatAccountingCurrency, formatCurrency, formatNumber } from "@/freight/lib/format";
import { formatAccountingCurrencyParts } from "@/freight/lib/currencyParts";
import { formatDate } from "@/freight/lib/format";
import type { FixedCostRow } from "@/freight/lib/dataverse/fixedCosts";
import type { PlannedCostRow } from "@/freight/lib/dataverse/plannedCosts";
import type { PnlCategoryNode, PnlCenterNode, PnlSummary } from "@/freight/lib/selectors/fixedCostsPnl";
import { variancePctOf } from "@/freight/lib/selectors/fixedCostsPnl";
import Copy01Icon from "@hugeicons/core-free-icons/Copy01Icon";
import Robot01Icon from "@hugeicons/core-free-icons/Robot01Icon";
import { CellContextMenu } from "@/freight/components/common/CellContextMenu";
import { TYRO_CHAT_TONE } from "@/freight/components/layout/TyroChatButton";
import { categoryLabel, categoryOriginal } from "@/freight/data/expenseCategoryLabels";
import { invoiceMenuItem } from "@/freight/lib/invoiceAsk";
import { useBrandAccent } from "@/freight/hooks/useBrandAccent";
import { useLocale } from "@/hooks/useLocale";
import { cn } from "@/lib/utils";


const TH =
  "px-3.5 py-3 text-[0.75rem] font-semibold tracking-[0.01em] text-brand whitespace-nowrap";

const LABEL_MIN = 300;
const LABEL_PCT = 30;

export const PNL_DEFAULT_COLUMNS: readonly GroupedColumn[] = [
  { field: "annualBudgetUsd", labelKey: "fc.pnl.col.annual", width: 140, align: "right" },
  { field: "periodBudgetUsd", labelKey: "fc.pnl.col.budgetPeriod", width: 140, align: "right" },
  { field: "projectedUsd", labelKey: "fc.pnl.col.projected", width: 140, align: "right" },
  { field: "actualUsd", labelKey: "fc.pnl.col.actual", width: 140, align: "right" },
  { field: "varianceUsd", labelKey: "fc.pnl.col.variance", width: 140, align: "right" },
  { field: "variancePct", labelKey: "fc.pnl.col.variancePct", width: 100, align: "right" },
];

const PNL_NUMERIC: ReadonlySet<string> = new Set(PNL_DEFAULT_COLUMNS.map((c) => c.field));

const PNL_DEFAULT_SORT: GroupSort = { field: "periodBudgetUsd", direction: "desc" };

const PNL_FILTERABLE: ReadonlySet<string> = new Set([
  "costCenter",
  "category",
  "voucher",
  "accountName",
  "party",
  "description",
]);

export function PnlGroupTable({
  summary,
  singleMonth,
  searchActive,
  emptyText,
  onOpenInActual,
  onFilterByValue,
  columns,
  onReorder,
}: {
  summary: PnlSummary;
  singleMonth: boolean;
  searchActive: boolean;
  emptyText: string;
  onOpenInActual?: (costCenter: string) => void;
  onFilterByValue?: (field: string, value: string) => void;
  columns: readonly GroupedColumn[];
  onReorder: (fields: string[]) => void;
}) {
  const { t, locale } = useLocale();
  const isMobile = useIsMobile();
  const scrollerRef = React.useRef<HTMLDivElement>(null);
  const stuck = useHorizontalOverflow(scrollerRef);
  const stickyCell = stuck ? "sticky left-0 z-[1] bg-[var(--plane-0)]" : "";
  const [open, setOpen] = React.useState<Set<string>>(() => new Set());
  const [openCats, setOpenCats] = React.useState<Set<string>>(() => new Set());
  const [openGroups, setOpenGroups] = React.useState<Set<string>>(() => new Set());
  const toggleGroup = React.useCallback((key: string) => {
    setOpenGroups((prev) => (prev.has(key) ? new Set<string>() : new Set([key])));
  }, []);

  const toggle = React.useCallback((key: string) => {
    setOpen((prev) => (prev.has(key) ? new Set<string>() : new Set([key])));
  }, []);

  const cellColumns = React.useMemo(
    () => [
      { field: "costCenter", labelKey: "fc.budget.col.costCenter" },
      { field: "category", labelKey: "fc.budget.col.category" },
      { field: "annualBudgetUsd", labelKey: "fc.pnl.col.annual" },
      {
        field: "periodBudgetUsd",
        labelKey: singleMonth ? "fc.pnl.col.budgetMonth" : "fc.pnl.col.budgetPeriod",
      },
      { field: "projectedUsd", labelKey: "fc.pnl.col.projected" },
      { field: "actualUsd", labelKey: "fc.pnl.col.actual" },
      { field: "varianceUsd", labelKey: "fc.pnl.col.variance" },
      { field: "variancePct", labelKey: "fc.pnl.col.variancePct" },
      { field: "invoiceDate", labelKey: "fc.col.invoiceDate" },
      { field: "createdDate", labelKey: "fc.col.createdDate" },
      { field: "dayDiff", labelKey: "fc.col.dayDiff" },
      { field: "voucher", labelKey: "fc.col.voucher" },
      { field: "accountName", labelKey: "fc.col.accountName" },
      { field: "party", labelKey: "fc.col.party" },
      { field: "description", labelKey: "fc.col.description" },
      { field: "amountUsd", labelKey: "fc.col.amount" },
    ],
    [singleMonth],
  );

  const [cellAsk, setCellAsk] = React.useState<CellAskTarget | null>(null);

  const [sort, setSort] = React.useState<GroupSort>(PNL_DEFAULT_SORT);
  const { dragIndex, dragPropsFor, keyDownFor, handleSort, dropEdgeClass } = useGroupedHeader({
    columns,
    onReorder,
    sort,
    onSortChange: setSort,
    numericFields: PNL_NUMERIC,
  });

  const centers = React.useMemo(() => {
    const num = (n: object) =>
      (n as unknown as Record<string, number | null>)[sort.field] ?? null;
    const centerValue = (n: PnlCenterNode) => (sort.field === "label" ? n.costCenter : num(n));
    const catValue = (n: PnlCategoryNode) =>
      sort.field === "label" ? categoryLabel(n.category) : num(n);
    return sortSiblings(summary.centers, centerValue, sort.direction, locale).map((c) => ({
      ...c,
      categories: sortSiblings(c.categories, catValue, sort.direction, locale),
    }));
  }, [summary.centers, sort, locale]);

  const renderRows = React.useMemo(() => {
    const grouped = groupByParent(centers, (c) => c.costCenter);
    const out: Array<
      | { kind: "group"; name: string; items: typeof centers; totals: PnlAmountsLike }
      | { kind: "item"; item: (typeof centers)[number]; parent: string | null }
    > = [];
    for (const node of grouped) {
      if (node.kind === "item") {
        out.push({ kind: "item", item: node.item, parent: null });
        continue;
      }
      const totals: PnlAmountsLike = node.items.reduce<PnlAmountsLike>(
        (acc, c) => ({
          annualBudgetUsd: acc.annualBudgetUsd + c.annualBudgetUsd,
          periodBudgetUsd: acc.periodBudgetUsd + c.periodBudgetUsd,
          projectedUsd: acc.projectedUsd + c.projectedUsd,
          actualUsd: acc.actualUsd + c.actualUsd,
          varianceUsd: acc.varianceUsd + c.varianceUsd,
          variancePct: null,
        }),
        { annualBudgetUsd: 0, periodBudgetUsd: 0, projectedUsd: 0, actualUsd: 0, varianceUsd: 0, variancePct: null },
      );
      totals.variancePct = variancePctOf(totals.periodBudgetUsd, totals.varianceUsd);
      out.push({ kind: "group", name: node.name, items: node.items, totals });
      for (const item of node.items) out.push({ kind: "item", item, parent: node.name });
    }
    return out;
  }, [centers]);

  const toggleCat = React.useCallback((key: string) => {
    setOpenCats((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }, []);

  if (summary.centers.length === 0) {
    return (
      <div className="flex flex-1 items-center justify-center px-6 py-14 text-center">
        <p className="text-[0.8125rem] text-muted-foreground">{emptyText}</p>
      </div>
    );
  }

  const budgetLabel = singleMonth ? t("fc.pnl.col.budgetMonth") : t("fc.pnl.col.budgetPeriod");

  if (isMobile) {
    return (
      <PnlGroupCards
        summary={summary}
        budgetLabel={budgetLabel}
        open={open}
        onToggle={toggle}
        openCats={openCats}
        onToggleCat={toggleCat}
        onOpenInActual={onOpenInActual}
      />
    );
  }

  const tableWidth = LABEL_MIN + columns.reduce((w, c) => w + c.width, 0);

  return (
    <div
      ref={scrollerRef}
      className="relative min-h-0 min-w-0 max-w-full flex-1 overflow-auto bg-[var(--plane-0)]"
    >
      {
}
      <table
        className="h-full border-collapse table-fixed text-[0.8125rem] tabular-nums"
        style={{ width: "100%", minWidth: tableWidth }}
      >
        <colgroup>
          {
}
          <col style={{ width: `${LABEL_PCT}%`, minWidth: LABEL_MIN }} />
          {columns.map((c) => (
            <col key={c.field} style={{ width: `${(100 - LABEL_PCT) / columns.length}%` }} />
          ))}
        </colgroup>
        {
}
        <thead className="sticky top-0 z-10">
          <tr>
            {
}
            <th
              tabIndex={0}
              onClick={() => handleSort("label")}
              title={t("fc.col.sortHint")}
              className={cn(
                TH,
                "pl-4 pr-3 text-left bg-[var(--plane-0)]",
                "shadow-[inset_0_-1px_0_0_color-mix(in_oklab,var(--brand-via)_40%,transparent)]",
                "cursor-pointer select-none hover:bg-[color-mix(in_oklab,var(--foreground)_4%,var(--plane-0))]",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand/40",
                sort.field === "label" && "text-foreground shadow-[inset_0_-2px_0_0_var(--brand-via)]",
                stuck && "sticky left-0 z-20",
              )}
            >
              <span className="inline-flex items-center gap-1">
                <span lang={locale}>{t("fc.pnl.col.label")}</span>
                <SortGlyph active={sort.field === "label"} direction={sort.direction} />
              </span>
            </th>
            {columns.map((c, index) => {
              const active = sort.field === c.field;
              const edge = dropEdgeClass(index);
              return (
                <th
                  key={c.field}
                  tabIndex={0}
                  onClick={() => handleSort(c.field)}
                  onKeyDown={(e) => keyDownFor(e, index)}
                  title={t("fc.col.reorderHint")}
                  {...dragPropsFor(index)}
                  className={cn(
                    TH,
                    "text-right bg-[var(--plane-0)]",
                    "shadow-[inset_0_-1px_0_0_color-mix(in_oklab,var(--brand-via)_40%,transparent)]",
                    "cursor-pointer select-none hover:bg-[color-mix(in_oklab,var(--foreground)_4%,var(--plane-0))]",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand/40",
                    c.field === "annualBudgetUsd" && "hidden lg:table-cell",
                    c.field === "varianceUsd" && "border-l border-[var(--plane-line)]",
                    dragIndex === index && "opacity-40",
                    active && !edge && "text-foreground shadow-[inset_0_-2px_0_0_var(--brand-via)]",
                    edge,
                  )}
                >
                  <PnlHeadLabel
                    field={c.field}
                    labelKey={c.labelKey}
                    budgetLabel={budgetLabel}
                    locale={locale}
                    t={t}
                    active={active}
                    direction={sort.direction}
                  />
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {renderRows.map((row) => {
            if (row.kind === "group") {
              return (
                <GroupRow
                  key={`g:${row.name}`}
                  name={row.name}
                  totals={row.totals}
                  memberCount={row.items.length}
                  open={openGroups.has(row.name)}
                  onToggle={() => toggleGroup(row.name)}
                  columns={columns}
                  stickyCell={stickyCell}
                  t={t}
                  locale={locale}
                />
              );
            }
            const center = row.item;
            const inGroup = row.parent !== null;
            if (inGroup && !openGroups.has(row.parent as string)) return null;
            const expanded = open.has(center.key);
            return (
              <React.Fragment key={center.key}>
                {
}
                <tr
                  onClick={() => toggle(center.key)}
                  className={cn(
                    "group/center cursor-pointer border-t border-[var(--plane-line)] first:border-t-0",
                    "[&>td]:transition-colors [&>td]:duration-100",
                    expanded ? "[&>td]:bg-[var(--plane-1)]" : "hover:[&>td]:bg-[var(--plane-1)]",
                  )}
                >
                  <td
                    data-col="costCenter"
                    data-value={center.costCenter}
                    className={cn(
                      "relative pl-4 pr-3 py-3 align-middle",
                      inGroup && "before:absolute before:left-6 before:top-0 before:bottom-0 before:w-px",
                      inGroup && "before:bg-[var(--plane-line-soft)] before:content-['']",
                      stickyCell,
                    )}
                  >
                    <span className={cn("relative flex min-w-0 items-center gap-2", inGroup && "pl-6")}>
                      <button
                        type="button"
                        aria-expanded={expanded}
                        onClick={(e) => {
                          e.stopPropagation();
                          toggle(center.key);
                        }}
                        className="flex min-w-0 flex-1 items-center gap-2 rounded-sm text-left outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
                      >
                        <ChevronDown
                          className={cn(
                            "size-4 shrink-0 transition-transform duration-150 ease-out",
                            expanded ? "rotate-0 text-foreground/[0.55]" : "-rotate-90 text-foreground/[0.45]",
                            "group-hover/center:text-foreground",
                          )}
                        />
                        <CenterChip name={center.costCenter} />
                        <span className="min-w-0">
                          <span className="block truncate text-[0.84375rem] font-semibold tracking-[-0.006em] text-foreground">
                            {center.costCenter}
                          </span>
                          <CenterSubline center={center} t={t} />
                        </span>
                      </button>
                      {
}
                    </span>
                  </td>
                  {columns.map((c) => (
                    <PnlCell key={c.field} field={c.field} tier="center" node={center} dash={!center.hasBudget} />
                  ))}
                </tr>

                {expanded && (
                  <>
                    {center.categories.map((cat) => {
                      const canOpen = cat.rows.length > 0 || cat.planRows.length > 0;
                      const catOpen = canOpen && openCats.has(cat.key);
                      return (
                        <React.Fragment key={cat.key}>
                          <tr
                            onClick={canOpen ? () => toggleCat(cat.key) : undefined}
                            className={cn(
                              "border-b border-[var(--plane-line-soft)]",
                              canOpen &&
                                "group/cat cursor-pointer [&>td]:transition-colors [&>td]:duration-100 hover:[&>td]:bg-[var(--plane-1)]",
                              catOpen && "[&>td]:bg-[var(--plane-1)]",
                            )}
                          >
                            <td
                              data-col="category"
                              data-value={categoryLabel(cat.category)}
                              title={categoryOriginal(cat.category)}
                              className={cn(
                                "relative pl-4 pr-3 py-2 align-middle",
                                "before:absolute before:left-6 before:top-0 before:bottom-0 before:w-px",
                                "before:bg-[var(--plane-line-soft)] before:content-['']",
                                stickyCell,
                              )}
                            >
                              {
}
                              <span className="relative flex min-w-0 items-center gap-1.5 pl-6">
                                {canOpen ? (
                                  <button
                                    type="button"
                                    aria-expanded={catOpen}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      toggleCat(cat.key);
                                    }}
                                    className="flex min-w-0 flex-1 items-center gap-1.5 rounded-sm text-left outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
                                  >
                                    <ChevronDown
                                      className={cn(
                                        "size-3 shrink-0 text-foreground/[0.45] transition-transform duration-150 ease-out",
                                        catOpen ? "rotate-0" : "-rotate-90",
                                        "group-hover/cat:text-foreground",
                                      )}
                                    />
                                    <span className="truncate text-[0.75rem] font-medium text-foreground/[0.78]">
                                      {categoryLabel(cat.category)}
                                    </span>
                                    <span className="shrink-0 text-[0.625rem] font-semibold tabular-nums text-foreground/[0.45]">
                                      {formatNumber(cat.rows.length)}
                                    </span>
                                  </button>
                                ) : (
                                  <>
                                    <span aria-hidden className="size-3 shrink-0" />
                                    <span className="truncate text-[0.75rem] font-medium text-foreground/[0.78]">
                                      {categoryLabel(cat.category)}
                                    </span>
                                  </>
                                )}
                              </span>
                            </td>
                            {columns.map((c) => (
                              <PnlCell
                                key={c.field}
                                field={c.field}
                                tier="cat"
                                node={cat}
                                dash={cat.periodBudgetUsd === 0}
                              />
                            ))}
                          </tr>

                          {catOpen && (
                            <tr className="[&>td]:bg-[var(--plane-1)]">
                              {
}
                              <td
                                data-fc-cost-center={center.costCenter}
                                colSpan={1 + columns.length}
                                className="px-4 pb-3 pt-1"
                              >
                                {
}
                                <CategoryPlanRows rows={cat.planRows} locale={locale} />
                                {cat.rows.length > 0 && (
                                  <CategoryTransactions
                                    rows={cat.matchedRows ?? cat.rows}
                                    totalCount={cat.rows.length}
                                    costCenter={center.costCenter}
                                    locale={locale}
                                    onOpenInActual={onOpenInActual}
                                  />
                                )}
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      );
                    })}
                  </>
                )}
              </React.Fragment>
            );
          })}
          {
}
          <tr aria-hidden className="h-full">
            <td colSpan={1 + columns.length} />
          </tr>
        </tbody>
        {
}
        <tfoot className="sticky bottom-0 z-10">
          {
}
          {
}
          <tr className="[&>td]:bg-[var(--plane-2)] [&>td]:shadow-[inset_0_1px_0_0_var(--plane-line-strong)]">
            <td
              className={cn(
                "pl-4 pr-3 py-3.5 align-middle",
                stuck && "sticky left-0 z-20 bg-[var(--plane-2)]",
              )}
            >
              <span className="flex min-w-0 items-center gap-2">
                <ThTip
                  locale={locale}
                  label={searchActive ? t("fc.pnl.totalFiltered") : t("fc.pnl.total")}
                  icon={Calculator01Icon}
                  lead={t("fc.total.hint")}
                  align="start"
                  side="top"
                  className="text-[0.75rem] font-semibold text-foreground"
                />
              </span>
            </td>
            {columns.map((c) => (
              <PnlCell key={c.field} field={c.field} tier="total" node={summary.totals} />
            ))}
          </tr>
        </tfoot>
      </table>

      {
}
      <CellContextMenuHost
        scrollerRef={scrollerRef}
        columns={cellColumns}
        onAsk={setCellAsk}
        onFilterByValue={onFilterByValue}
        filterableFields={PNL_FILTERABLE}
        extraItems={(ctx) => [
          ...invoiceMenuItem({ voucher: ctx.voucher, company: ctx.company, t }),
          ...(onOpenInActual && ctx.costCenter
            ? [
                {
                  key: "openActual",
                  label: t("fc.pnl.openInActual"),
                  icon: ArrowUpRight01Icon,
                  separatorBefore: true,
                  onSelect: () => onOpenInActual(ctx.costCenter as string),
                },
              ]
            : []),
        ]}
      />
      {cellAsk && (
        <FixedCostCellAsk
          target={cellAsk}
          contextPrefix={t("fc.tab.pnl")}
          onClose={() => setCellAsk(null)}
        />
      )}
    </div>
  );
}


type Tier = "total" | "center" | "cat" | "line";

function GroupRow({
  name,
  totals,
  memberCount,
  open,
  onToggle,
  columns,
  stickyCell,
  t,
  locale,
}: {
  name: string;
  totals: PnlAmountsLike;
  memberCount: number;
  open: boolean;
  onToggle: () => void;
  columns: readonly { field: string }[];
  stickyCell: string;
  t: (k: string) => string;
  locale: string;
}) {
  return (
    <tr
      onClick={onToggle}
      className={cn(
        "group/grp cursor-pointer border-t border-[var(--plane-line)] first:border-t-0",
        "[&>td]:transition-colors [&>td]:duration-100",
        open ? "[&>td]:bg-[var(--plane-1)]" : "hover:[&>td]:bg-[var(--plane-1)]",
      )}
    >
      <td
        data-col="costCenter"
        data-value={name}
        className={cn("pl-4 pr-3 py-3 align-middle", stickyCell)}
      >
        <span className="flex min-w-0 items-center gap-2">
          <button
            type="button"
            aria-expanded={open}
            onClick={(e) => {
              e.stopPropagation();
              onToggle();
            }}
            className="flex min-w-0 flex-1 items-center gap-2 rounded-sm text-left outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
          >
            <ChevronDown
              className={cn(
                "size-4 shrink-0 transition-transform duration-150 ease-out",
                open ? "rotate-0 text-brand" : "-rotate-90 text-brand/70",
              )}
            />
            <CenterChip name={name} />
            <span lang={locale} className="min-w-0 truncate text-[0.875rem] font-bold tracking-[-0.006em] text-foreground">
              {name}
            </span>
            <span className="shrink-0 rounded-full bg-[var(--plane-2)] px-2 py-0.5 text-[0.65625rem] font-semibold tabular-nums text-foreground/[0.55]">
              {formatNumber(memberCount)}
            </span>
          </button>
        </span>
      </td>
      {columns.map((c) => (
        <PnlCell
          key={c.field}
          field={c.field}
          tier="center"
          node={totals}
          dash={totals.periodBudgetUsd === 0}
        />
      ))}
    </tr>
  );
}

type PnlAmountsLike = {
  annualBudgetUsd: number;
  periodBudgetUsd: number;
  projectedUsd: number;
  actualUsd: number;
  varianceUsd: number;
  variancePct: number | null;
};

const MONEY_TIER: Record<Tier, string> = {
  total: "px-3.5 py-3.5 align-middle text-[0.9375rem] font-bold tracking-[-0.012em] text-foreground",
  center: "px-3.5 py-3 align-middle text-[0.875rem] font-semibold tracking-[-0.01em] text-foreground",
  cat: "px-3.5 py-2 align-middle text-[0.78125rem] text-foreground/[0.78]",
  line: "px-3 py-2 align-middle text-[0.71875rem] text-foreground/[0.55]",
};



function SortGlyph({ active, direction }: { active: boolean; direction: "asc" | "desc" }) {
  if (!active) return <ChevronsUpDown className="size-3 shrink-0 opacity-30" />;
  return direction === "asc" ? (
    <ChevronUp className="size-3 shrink-0" />
  ) : (
    <ChevronDown className="size-3 shrink-0" />
  );
}

function PnlHeadLabel({
  field,
  labelKey,
  budgetLabel,
  locale,
  t,
  active,
  direction,
}: {
  field: string;
  labelKey: string;
  budgetLabel: string;
  locale: string;
  t: (k: string) => string;
  active: boolean;
  direction: "asc" | "desc";
}) {
  const glyph = <SortGlyph active={active} direction={direction} />;
  if (field === "annualBudgetUsd") {
    return (
      <span className="inline-flex flex-row-reverse items-center gap-1">
        {glyph}
        <ThTip
          locale={locale}
          label={t("fc.pnl.col.annual")}
          unit={t("fc.unit.usd")}
          icon={Alert02Icon}
          lead={t("fc.col.annual.hint")}
          note={t("fc.col.annual.note")}
        />
      </span>
    );
  }
  if (field === "periodBudgetUsd") {
    return (
      <span className="inline-flex flex-row-reverse items-center gap-1">
        {glyph}
        <ThTip
          locale={locale}
          label={budgetLabel}
          unit={t("fc.unit.usd")}
          icon={TargetDollarIcon}
          lead={t("fc.pnl.col.budgetPeriod.hint")}
          note={t("fc.col.budget.note")}
        />
      </span>
    );
  }
  if (field === "projectedUsd") {
    return (
      <span className="inline-flex flex-row-reverse items-center gap-1">
        {glyph}
        <ThTip
          locale={locale}
          label={t("fc.pnl.col.projected")}
          unit={t("fc.unit.usd")}
          icon={CalendarCheckIn01Icon}
          lead={t("fc.pnl.col.projected.hint")}
          note={t("fc.pnl.col.projected.note")}
        />
      </span>
    );
  }
  if (field === "varianceUsd") {
    return (
      <span className="inline-flex flex-row-reverse items-center gap-1">
        {glyph}
        <ThTip
          locale={locale}
          label={t("fc.pnl.col.variance")}
          unit={t("fc.unit.usd")}
          icon={BalanceScaleIcon}
          lead={t("fc.pnl.col.variance.hint")}
          note={t("fc.pnl.col.variance.note")}
        />
      </span>
    );
  }
  if (field === "variancePct") {
    return (
      <span className="inline-flex flex-row-reverse items-center gap-1">
        {glyph}
        <ThTip
          locale={locale}
          label={t("fc.pnl.col.variancePct")}
          icon={PercentCircleIcon}
          lead={t("fc.pnl.col.variancePct.hint")}
          note={t("fc.pnl.col.variancePct.note")}
        />
      </span>
    );
  }
  return (
    <span className="inline-flex flex-row-reverse items-center gap-1">
      {glyph}
      <span>
        <span lang={locale}>{t(labelKey)}</span>
        <span className="num-unit ml-1 normal-case tracking-normal">{t("fc.unit.usd")}</span>
      </span>
    </span>
  );
}

function PnlCell({
  field,
  tier,
  node,
  dash,
}: {
  field: string;
  tier: Tier;
  node: {
    annualBudgetUsd: number;
    periodBudgetUsd: number;
    projectedUsd: number;
    actualUsd: number;
    varianceUsd: number;
    variancePct: number | null;
  };
  dash?: boolean;
}) {
  switch (field) {
    case "annualBudgetUsd":
      return (
        <Money
          field={field}
          className="hidden lg:table-cell"
          tier={tier}
          ink={tier === "cat" ? undefined : "quiet"}
          value={node.annualBudgetUsd}
          dash={dash}
        />
      );
    case "periodBudgetUsd":
      return <Money field={field} tier={tier} value={node.periodBudgetUsd} dash={dash} />;
    case "projectedUsd":
      return <Money field={field} tier={tier} ink="quiet" value={node.projectedUsd} />;
    case "actualUsd":
      return <Money field={field} tier={tier} value={node.actualUsd} />;
    case "varianceUsd":
      return <Money field={field} tier={tier} tone divider value={node.varianceUsd} />;
    default:
      return <Pct field={field} tier={tier} value={node.variancePct} />;
  }
}

function Money({
  value,
  tier = "center",
  tone,
  dash,
  divider,
  ink,
  field,
  className,
}: {
  value: number;
  tier?: Tier;
  tone?: boolean;
  dash?: boolean;
  divider?: boolean;
  ink?: "quiet";
  field?: string;
  className?: string;
}) {
  const base = cn(
    "text-right whitespace-nowrap",
    MONEY_TIER[tier],
    divider && "border-l border-[var(--plane-line)]",
    ink === "quiet" && "text-foreground/[0.55]",
    className,
  );
  if (dash && value === 0)
    return (
      <td data-col={field} data-value={field ? "—" : undefined} className={cn(base, "text-pl-neutral/70")}>
        —
      </td>
    );

  const p = formatAccountingCurrencyParts(value);
  return (
    <td
      data-col={field}
      data-value={field ? formatAccountingCurrency(value) : undefined}
      className={cn(base, tone && (value < 0 ? "text-pl-neg" : value > 0 ? "text-pl-pos" : undefined))}
    >
      {
}
      {p.paren && "("}
      {p.sign}
      {
}
      {p.body}
      {p.paren && ")"}
      {
}
      {!p.paren && (
        <span aria-hidden className="invisible select-none">
          )
        </span>
      )}
    </td>
  );
}

function Pct({
  value,
  tier = "center",
  field,
}: {
  value: number | null;
  tier?: Tier;
  field?: string;
}) {
  const base = cn("text-right whitespace-nowrap", MONEY_TIER[tier]);
  if (value === null)
    return (
      <td data-col={field} data-value={field ? "—" : undefined} className={cn(base, "text-pl-neutral/70")}>
        —
      </td>
    );
  const Arrow = value < 0 ? TrendingUp : TrendingDown;
  return (
    <td
      data-col={field}
      data-value={field ? `${formatNumber(Math.round(value))}%` : undefined}
      className={cn(base, value < 0 ? "text-pl-neg" : value > 0 ? "text-pl-pos" : undefined)}
    >
      <span className="inline-flex items-center justify-end gap-1">
        {value !== 0 && <Arrow aria-hidden className="size-3 shrink-0 opacity-70" />}
        <span>
          {formatNumber(Math.round(value))}
          <span className="num-unit">%</span>
        </span>
      </span>
    </td>
  );
}


function ThTip({
  label,
  icon,
  lead,
  rows,
  note,
  align = "end",
  side = "bottom",
  locale,
  className,
  unit,
}: {
  label: string;
  icon: IconSvgElement;
  lead: string;
  unit?: string;
  rows?: { label: string; value: React.ReactNode }[];
  note?: string;
  align?: "start" | "end";
  side?: "top" | "bottom";
  locale: string;
  className?: string;
}) {
  return (
    <RichTooltip
      icon={icon}
      title={label}
      lead={lead}
      rows={rows}
      note={note}
      side={side}
      align={align}
      width={320}
    >
      <button
        type="button"
        className={cn(
          "group/th inline-flex cursor-help items-center gap-1 rounded-sm outline-none",
          "focus-visible:ring-2 focus-visible:ring-brand/40",
          align === "end" && "flex-row-reverse",
          className,
        )}
      >
        <HugeiconsIcon
          icon={InformationCircleIcon}
          size={11}
          strokeWidth={2}
          aria-hidden
          className="shrink-0 text-foreground/[0.3] transition-colors group-hover/th:text-foreground/[0.6]"
        />
        <span lang={locale}>
          {label}
          {unit && <span className="num-unit ml-1 normal-case tracking-normal">{unit}</span>}
        </span>
      </button>
    </RichTooltip>
  );
}


function CenterSubline({
  center,
  t,
}: {
  center: PnlCenterNode;
  t: (k: string) => string;
}) {
  if (center.hasActual) return null;
  return (
    <span className="mt-px block truncate text-[0.65625rem] font-medium tracking-[0.04em] text-foreground/[0.45]">
      {t("fc.pnl.noActual")}
    </span>
  );
}


function CategoryPlanRows({
  rows,
  locale,
}: {
  rows: PlannedCostRow[];
  locale: string;
}) {
  const { t } = useLocale();
  const isMobile = useIsMobile();
  if (rows.length === 0) return null;

  return (
    <div className="fc-reveal ml-10 mb-1 max-md:ml-4 min-w-0 max-w-full overflow-hidden rounded-xl bg-[var(--plane-0)] shadow-[inset_0_1px_2px_0_color-mix(in_oklab,var(--foreground)_7%,transparent)] ring-1 ring-[var(--plane-line)]">
      <div className="flex items-center gap-2 border-b border-[var(--plane-line-soft)] bg-[var(--plane-1)] px-3 py-1.5">
        <span
          lang={locale}
          className="text-[0.625rem] font-bold uppercase tracking-[0.13em] text-foreground/[0.55]"
        >
          {t("fc.pnl.plannedLabel")}
        </span>
        <span className="inline-flex h-4 min-w-5 items-center justify-center rounded-full bg-[var(--plane-2)] px-1.5 text-[0.59375rem] font-semibold tabular-nums text-foreground/[0.78] ring-1 ring-[var(--plane-line)]">
          {formatNumber(rows.length)}
        </span>
      </div>
      <div className="max-h-64 min-w-0 max-w-full overflow-y-auto overscroll-contain">
        {isMobile ? (
          <ul className="min-w-0 divide-y divide-foreground/[0.04]">
            {rows.map((r, i) => (
              <li key={`${r.dateIso}-${i}`} className="min-w-0 px-3 py-1.5">
                <span className="flex min-w-0 items-baseline justify-between gap-2">
                  <span className="truncate text-[0.75rem]">
                    {r.description || r.companyName || r.companyCode}
                  </span>
                  <span className="shrink-0 text-[0.75rem] font-medium tabular-nums">
                    {formatCurrency(r.monthlyBudgetUsd)}
                  </span>
                </span>
                <span className="mt-0.5 block truncate text-[0.6875rem] text-muted-foreground">
                  {r.dateIso ? formatDate(r.dateIso) : "—"}
                  {r.description ? ` · ${r.companyName || r.companyCode}` : ""}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <table className="w-full border-collapse text-[0.75rem] tabular-nums">
            <thead className="sticky top-0 z-[1] bg-[var(--plane-0)]">
              <tr
                lang={locale}
                className="text-[0.59375rem] font-bold uppercase tracking-[0.12em] text-foreground/[0.45]"
              >
                <th className="px-3 py-1.5 text-left">{t("fc.planned.col.date")}</th>
                <th className="px-3 py-1.5 text-left">{t("fc.budget.col.company")}</th>
                <th className="px-3 py-1.5 text-left">{t("fc.planned.col.description")}</th>
                <th className="px-3 py-1.5 text-right">{t("fc.col.amount")}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr
                  key={`${r.dateIso}-${i}`}
                  className={cn(i % 2 === 1 && "bg-[color-mix(in_oklab,var(--foreground)_2.2%,transparent)]")}
                >
                  <td
                    data-col="planDate"
                    data-value={r.dateIso ? formatDate(r.dateIso) : ""}
                    className="whitespace-nowrap px-3 py-1.5 text-[0.71875rem] text-foreground/[0.55]"
                  >
                    {r.dateIso ? formatDate(r.dateIso) : "—"}
                  </td>
                  <td
                    data-col="companyName"
                    data-value={r.companyName || r.companyCode}
                    className="max-w-[11.25rem] truncate px-3 py-1.5 text-[0.71875rem] text-foreground/[0.55]"
                    title={r.companyName || r.companyCode}
                  >
                    {r.companyName || r.companyCode}
                  </td>
                  <td
                    data-col="description"
                    data-value={r.description}
                    className="max-w-[17.5rem] truncate px-3 py-1.5 text-[0.71875rem] text-foreground/[0.55]"
                    title={r.description}
                  >
                    {r.description || "—"}
                  </td>
                  <td
                    data-col="projectedUsd"
                    data-value={formatCurrency(r.monthlyBudgetUsd)}
                    className="whitespace-nowrap px-3 py-1.5 text-right text-[0.78125rem] font-semibold text-foreground"
                  >
                    {formatCurrency(r.monthlyBudgetUsd)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}


const MAX_LINES = 100;

function CategoryTransactions({
  rows,
  totalCount,
  costCenter,
  locale,
  onOpenInActual,
}: {
  rows: FixedCostRow[];
  totalCount?: number;
  costCenter: string;
  locale: string;
  onOpenInActual?: (costCenter: string) => void;
}) {
  const { t } = useLocale();
  const isMobile = useIsMobile();
  const accent = useBrandAccent();
  const [rowMenu, setRowMenu] = React.useState<
    { row: FixedCostRow; x: number; y: number } | null
  >(null);
  const [rowAsk, setRowAsk] = React.useState<CellAskTarget | null>(null);

  if (rows.length === 0) {
    return (
      <p className="py-1 text-[0.75rem] text-muted-foreground">{t("fc.pnl.noActual")}</p>
    );
  }

  const shown = rows.slice(0, MAX_LINES);

  return (
    <div className="fc-reveal ml-10 max-md:ml-4 min-w-0 max-w-full overflow-hidden rounded-xl bg-[var(--plane-0)] shadow-[inset_0_1px_2px_0_color-mix(in_oklab,var(--foreground)_7%,transparent)] ring-1 ring-[var(--plane-line)]">
      <div className="flex items-center gap-2 border-b border-[var(--plane-line-soft)] bg-[var(--plane-1)] px-3 py-1.5">
        <span
          lang={locale}
          className="text-[0.625rem] font-bold uppercase tracking-[0.13em] text-foreground/[0.55]"
        >
          {t("fc.pnl.transactionsLabel")}
        </span>
        { }
        <span className="inline-flex h-4 min-w-5 items-center justify-center rounded-full bg-[var(--plane-2)] px-1.5 text-[0.59375rem] font-semibold tabular-nums text-foreground/[0.78] ring-1 ring-[var(--plane-line)]">
          {totalCount != null && totalCount !== rows.length
            ? `${formatNumber(rows.length)} / ${formatNumber(totalCount)}`
            : formatNumber(rows.length)}
        </span>
        <div className="flex-1" />
        {onOpenInActual && (
          <RichTooltip
            icon={ArrowUpRight01Icon}
            title={t("fc.pnl.openInActual")}
            lead={t("fc.pnl.openInActual.hint")}
            note={t("fc.pnl.openInActual.note")}
            side="top"
            align="end"
            width={320}
          >
            <button
              type="button"
              lang={locale}
              onClick={() => onOpenInActual(costCenter)}
              style={{ color: accent.solid }}
              className={cn(
                "inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1",
                "text-[0.65625rem] font-bold uppercase tracking-[0.06em]",
                "bg-[var(--plane-2)] ring-1 ring-[var(--plane-line)]",
                "transition-colors hover:bg-[color-mix(in_oklab,var(--brand-via)_16%,var(--plane-2))]",
                "outline-none focus-visible:ring-2 focus-visible:ring-brand/40",
              )}
            >
              {t("fc.pnl.openInActual")}
              <HugeiconsIcon icon={ArrowUpRight01Icon} size={12} strokeWidth={2.4} aria-hidden />
            </button>
          </RichTooltip>
        )}
      </div>
      <div className="max-h-64 min-w-0 max-w-full overflow-y-auto overscroll-contain">
        {
}
        {isMobile ? (
          <ul className="min-w-0 divide-y divide-foreground/[0.04]">
            {shown.map((r, i) => (
              <li key={`${r.voucher}-${r.account}-${i}`} className="min-w-0">
                <button
                  type="button"
                  onClick={(e) => {
                    const box = e.currentTarget.getBoundingClientRect();
                    setRowMenu({ row: r, x: box.left + 16, y: box.bottom });
                  }}
                  className="w-full min-w-0 px-3 py-1.5 text-left active:bg-[var(--plane-1)]"
                >
                  <span className="flex min-w-0 items-baseline justify-between gap-2">
                    <span className="truncate text-[0.75rem]">{r.accountName}</span>
                    <span className="shrink-0 text-[0.75rem] font-medium tabular-nums">
                      {formatCurrency(r.amountUsd)}
                    </span>
                  </span>
                  <span className="mt-0.5 flex min-w-0 items-center gap-1.5 text-[0.6875rem] text-muted-foreground">
                    <span className="truncate">
                      {r.invoiceDate ? formatDate(r.invoiceDate) : "—"} · {r.voucher}
                      {r.party ? ` · ${r.party}` : ""}
                    </span>
                    {
}
                    <span aria-hidden className="ml-auto shrink-0 text-foreground/[0.45]">
                      ⋯
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <table className="w-full border-collapse text-[0.75rem] tabular-nums">
            {
}
            <thead className="sticky top-0 z-[1] bg-[var(--plane-0)]">
              <tr
                lang={locale}
                className="text-[0.59375rem] font-bold uppercase tracking-[0.12em] text-foreground/[0.45]"
              >
                <th className="whitespace-nowrap px-3 py-1.5 text-left">{t("fc.col.invoiceDate")}</th>
                <th className="whitespace-nowrap px-3 py-1.5 text-left">{t("fc.col.createdDate")}</th>
                <th className="whitespace-nowrap px-3 py-1.5 text-right">{t("fc.col.dayDiff")}</th>
                <th className="px-3 py-1.5 text-left">{t("fc.col.voucher")}</th>
                <th className="px-3 py-1.5 text-left">{t("fc.col.accountName")}</th>
                <th className="px-3 py-1.5 text-left">{t("fc.col.party")}</th>
                <th className="px-3 py-1.5 text-left">{t("fc.col.description")}</th>
                <th className="px-3 py-1.5 text-right">{t("fc.col.amount")}</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((r, i) => (
                <tr
                  key={`${r.voucher}-${r.account}-${i}`}
                  data-fc-voucher={r.voucher}
                  data-fc-company={r.companyName}
                  className={cn(i % 2 === 1 && "bg-[color-mix(in_oklab,var(--foreground)_2.2%,transparent)]")}
                >
                  {
}
                  <td
                    data-col="invoiceDate"
                    data-value={r.invoiceDate ? formatDate(r.invoiceDate) : ""}
                    className="whitespace-nowrap px-3 py-1.5 text-[0.71875rem] text-foreground/[0.55]"
                  >
                    {r.invoiceDate ? formatDate(r.invoiceDate) : "—"}
                  </td>
                  {
}
                  <td
                    data-col="createdDate"
                    data-value={r.createdDate ? formatDate(r.createdDate) : ""}
                    className="whitespace-nowrap px-3 py-1.5 text-[0.71875rem] text-foreground/[0.55]"
                  >
                    {r.createdDate ? formatDate(r.createdDate) : "—"}
                  </td>
                  <td
                    data-col="dayDiff"
                    data-value={formatNumber(r.dayDiff)}
                    className="whitespace-nowrap px-3 py-1.5 text-right text-[0.71875rem] text-foreground/[0.55]"
                  >
                    {formatNumber(r.dayDiff)}
                  </td>
                  <td
                    data-col="voucher"
                    data-value={r.voucher}
                    className="whitespace-nowrap px-3 py-1.5 text-[0.71875rem] text-foreground/[0.55]"
                  >
                    {r.voucher}
                  </td>
                  <td
                    data-col="accountName"
                    data-value={r.accountName}
                    className="max-w-[11.25rem] truncate px-3 py-1.5 text-[0.75rem] text-foreground/[0.78]"
                    title={r.accountName}
                  >
                    {r.accountName}
                  </td>
                  <td
                    data-col="party"
                    data-value={r.party}
                    className="max-w-[10rem] truncate px-3 py-1.5 text-[0.71875rem] text-foreground/[0.55]"
                    title={r.party}
                  >
                    {r.party || "—"}
                  </td>
                  <td
                    data-col="description"
                    data-value={r.description}
                    className="max-w-[15rem] truncate px-3 py-1.5 text-[0.71875rem] text-foreground/[0.55]"
                    title={r.description}
                  >
                    {r.description}
                  </td>
                  {
}
                  <td
                    data-col="amountUsd"
                    data-value={formatCurrency(r.amountUsd)}
                    className="whitespace-nowrap px-3 py-1.5 text-right text-[0.78125rem] font-semibold text-foreground"
                  >
                    {formatCurrency(r.amountUsd)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      {rows.length > MAX_LINES && (
        <p className="px-3 py-1.5 text-[0.6875rem] text-muted-foreground">
          {t("fc.pnl.linesCapped")
            .replace("{shown}", formatNumber(MAX_LINES))
            .replace("{total}", formatNumber(rows.length))}
        </p>
      )}

      {
}
      {rowMenu && (
        <CellContextMenu
          x={rowMenu.x}
          y={rowMenu.y}
          onClose={() => setRowMenu(null)}
          items={[
            {
              key: "ask",
              label: t("fc.ask.menuAsk"),
              icon: Robot01Icon,
              accent: TYRO_CHAT_TONE.gradient,
              onSelect: () =>
                setRowAsk({
                  label: t("fc.col.voucher"),
                  value: rowMenu.row.voucher,
                  x: rowMenu.x,
                  y: rowMenu.y + 8,
                }),
            },
            {
              key: "copy",
              label: t("fc.ask.menuCopy"), icon: Copy01Icon,
              done: t("fc.ask.copied"),
              onSelect: () => navigator.clipboard?.writeText(rowMenu.row.voucher),
            },
            ...invoiceMenuItem({
              voucher: rowMenu.row.voucher,
              company: rowMenu.row.companyName,
              t,
            }),
          ]}
        />
      )}
      {rowAsk && (
        <FixedCostCellAsk
          target={rowAsk}
          contextPrefix={t("fc.tab.pnl")}
          onClose={() => setRowAsk(null)}
        />
      )}
    </div>
  );
}


function PnlGroupCards({
  summary,
  budgetLabel,
  open,
  onToggle,
  openCats,
  onToggleCat,
  onOpenInActual,
}: {
  summary: PnlSummary;
  budgetLabel: string;
  open: Set<string>;
  onToggle: (key: string) => void;
  openCats: Set<string>;
  onToggleCat: (key: string) => void;
  onOpenInActual?: (costCenter: string) => void;
}) {
  const { t, locale } = useLocale();
  return (
    <div className="flex min-h-0 w-full min-w-0 flex-1 flex-col">
      {
}
      <p className="shrink-0 border-b border-[var(--plane-line-soft)] px-3 py-1.5 text-[0.65625rem] leading-snug text-foreground/[0.55]">
        {t("fc.pnl.mobileNote")}
      </p>
      {
}
      <div className="min-h-0 min-w-0 flex-1 overflow-auto px-3 py-2 max-md:flex-none max-md:overflow-visible">
        <ul className="flex min-w-0 flex-col gap-2">
          {summary.centers.map((center) => {
            const expanded = open.has(center.key);
            return (
              <li
                key={center.key}
                className={cn(
                  "min-w-0 overflow-hidden rounded-2xl ring-1 ring-[var(--plane-line)]",
                  expanded ? "bg-[var(--plane-1)]" : "bg-[var(--plane-0)]",
                )}
              >
                <button
                  type="button"
                  onClick={() => onToggle(center.key)}
                  aria-expanded={expanded}
                  className="flex w-full items-start gap-2 px-3 py-2.5 text-left"
                >
                  <ChevronDown
                    className={cn(
                      "mt-0.5 size-3.5 shrink-0 text-muted-foreground transition-transform",
                      expanded ? "rotate-0" : "-rotate-90",
                    )}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[0.84375rem] font-semibold tracking-[-0.006em]">
                      {center.costCenter}
                    </span>
                    <span className="mt-1.5 grid min-w-0 grid-cols-2 items-baseline gap-x-3 gap-y-1">
                      <span
                        lang={locale}
                        className="truncate text-[0.59375rem] font-bold uppercase tracking-[0.12em] text-foreground/[0.45]"
                      >
                        {budgetLabel}
                      </span>
                      <span className="text-right text-[0.8125rem] tabular-nums text-foreground">
                        {formatAccountingCurrency(center.periodBudgetUsd)}
                      </span>
                      {
}
                      {center.projectedUsd !== 0 && (
                        <>
                          <span
                            lang={locale}
                            className="truncate text-[0.59375rem] font-bold uppercase tracking-[0.12em] text-foreground/[0.45]"
                          >
                            {t("fc.pnl.col.projected")}
                          </span>
                          <span className="text-right text-[0.8125rem] tabular-nums text-foreground">
                            {formatAccountingCurrency(center.projectedUsd)}
                          </span>
                        </>
                      )}
                      <span
                        lang={locale}
                        className="truncate text-[0.59375rem] font-bold uppercase tracking-[0.12em] text-foreground/[0.45]"
                      >
                        {t("fc.pnl.col.actual")}
                      </span>
                      <span className="text-right text-[0.8125rem] tabular-nums text-foreground">
                        {formatAccountingCurrency(center.actualUsd)}
                      </span>
                    </span>
                    <span
                      className={cn(
                        "mt-1.5 flex items-baseline justify-between border-t border-[var(--plane-line-soft)] pt-1.5 text-[0.875rem] font-bold tabular-nums",
                        center.varianceUsd < 0 ? "text-pl-neg" : "text-pl-pos",
                      )}
                    >
                      <span lang={locale} className="text-[0.59375rem] font-bold uppercase tracking-[0.12em]">
                        {t("fc.pnl.col.variance")}
                      </span>
                      <span>
                        {formatAccountingCurrency(center.varianceUsd)}
                        {center.variancePct !== null && (
                          <span className="ml-1.5 opacity-80">
                            {`${formatNumber(Math.round(center.variancePct))}%`}
                          </span>
                        )}
                      </span>
                    </span>
                  </span>
                </button>
                {expanded && (
                  <div className="min-w-0 border-t border-[var(--plane-line-soft)] px-3 py-2">
                    {
}
                    <ul className="flex flex-col gap-1">
                      {center.categories.map((cat) => {
                        const canOpen = cat.rows.length > 0 || cat.planRows.length > 0;
                        const catOpen = canOpen && openCats.has(cat.key);
                        return (
                          <li key={cat.key} className="min-w-0">
                            <button
                              type="button"
                              disabled={!canOpen}
                              aria-expanded={canOpen ? catOpen : undefined}
                              onClick={canOpen ? () => onToggleCat(cat.key) : undefined}
                              className={cn(
                                "flex w-full items-center gap-1.5 rounded-lg py-1 text-left text-[0.71875rem]",
                                canOpen && "px-1 active:bg-[var(--plane-2)]",
                              )}
                            >
                              {canOpen ? (
                                <ChevronDown
                                  className={cn(
                                    "size-3 shrink-0 text-foreground/[0.45] transition-transform",
                                    catOpen ? "rotate-0" : "-rotate-90",
                                  )}
                                />
                              ) : (
                                <span aria-hidden className="size-3 shrink-0" />
                              )}
                              <span
                                title={categoryOriginal(cat.category)}
                                className="min-w-0 flex-1 truncate text-muted-foreground"
                              >
                                {categoryLabel(cat.category)}
                              </span>
                              {canOpen && (
                                <span className="shrink-0 text-[0.625rem] font-semibold tabular-nums text-foreground/[0.45]">
                                  {formatNumber(cat.rows.length)}
                                </span>
                              )}
                              <span
                                className={cn(
                                  "shrink-0 tabular-nums",
                                  cat.varianceUsd < 0 ? "text-pl-neg" : "text-pl-pos",
                                )}
                              >
                                {formatAccountingCurrency(cat.varianceUsd)}
                              </span>
                            </button>
                            {catOpen && (
                              <div className="mb-1 mt-1">
                                <CategoryPlanRows rows={cat.planRows} locale={locale} />
                                {cat.rows.length > 0 && (
                                  <CategoryTransactions
                                    rows={cat.matchedRows ?? cat.rows}
                                    totalCount={cat.rows.length}
                                    costCenter={center.costCenter}
                                    locale={locale}
                                    onOpenInActual={onOpenInActual}
                                  />
                                )}
                              </div>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </div>
      {
}
      <MobileTotalBar
        label={t("fc.pnl.col.variance")}
        value={formatAccountingCurrency(summary.totals.varianceUsd)}
        tone={summary.totals.varianceUsd < 0 ? "text-pl-neg" : "text-pl-pos"}
      />
    </div>
  );
}
