import * as React from "react";
import { ChevronUp, ChevronDown, ChevronsUpDown } from "@/freight/icons";
import { cn } from "@/lib/utils";
import { useBrandAccent } from "@/freight/hooks/useBrandAccent";
import { isFormattedValueKey } from "@/freight/lib/dataverse/formatted";
import { reorderColumns } from "@/freight/lib/dataverse/columnOrder";
import { getFieldLabel } from "@/freight/lib/dataverse/fieldLabels";
import {
  STATUS_FIELDS,
  cellText,
  formatCellTitle,
  isNumericField,
} from "@/freight/lib/dataverse/cellFormat";
import { StatusPill } from "@/freight/components/data-management/StatusPill";
import { SkeletonRows } from "@/freight/components/data-management/SkeletonRows";
import { useIsMobile } from "@/hooks/use-mobile";
import { MobileRecordList, type MobileField } from "@/freight/components/common/MobileRecordList";
import { useLocale } from "@/hooks/useLocale";
import { useScrollEdges } from "@/freight/hooks/useScrollEdges";
import { useColumnDrag } from "@/freight/hooks/useColumnDrag";
import {
  applyColumnOrder,
  readColumnOrder,
  writeColumnOrder,
} from "@/freight/lib/columnOrderStore";

export interface SortState {
  field: string;
  direction: "asc" | "desc";
}

interface EntityRowsTableProps<T extends Record<string, unknown>> {
  rows: T[];
  columns?: string[];
  priorityColumns?: readonly string[];
  mobileSummaryColumns?: readonly string[];
  onRowClick?: (row: T, index: number) => void;
  selectedIndex?: number | null;
  emptyText?: string;
  loading?: boolean;
  maxHeight?: string;
  fill?: boolean;
  sort?: SortState | null;
  onSortChange?: (next: SortState) => void;
  hideColumns?: readonly string[];
  numberColumns?: readonly string[];
  columnOrderId?: string;
  className?: string;
}

export function EntityRowsTable<T extends Record<string, unknown>>({
  rows,
  columns,
  priorityColumns,
  mobileSummaryColumns,
  onRowClick,
  selectedIndex,
  emptyText,
  loading = false,
  maxHeight = "60vh",
  fill = false,
  sort,
  onSortChange,
  hideColumns,
  numberColumns,
  columnOrderId,
  className,
}: EntityRowsTableProps<T>) {
  const { t, locale } = useLocale();
  const accent = useBrandAccent();
  const [savedOrder, setSavedOrder] = React.useState<string[]>(() =>
    columnOrderId ? readColumnOrder(columnOrderId) : []
  );

  React.useEffect(() => {
    setSavedOrder(columnOrderId ? readColumnOrder(columnOrderId) : []);
  }, [columnOrderId]);
  const resolvedEmptyText = emptyText ?? t("dm.empty.default");

  const baseCols = React.useMemo(() => {
    const hidden = new Set(hideColumns ?? []);
    const strip = (list: string[]) =>
      hidden.size === 0 ? list : list.filter((c) => !hidden.has(c));
    if (columns && columns.length > 0) return strip([...columns]);
    if (rows.length === 0) return [];

    const useful = new Set<string>();
    for (const row of rows) {
      for (const [k, v] of Object.entries(row)) {
        if (k.startsWith("@") || isFormattedValueKey(k)) continue;
        if (useful.has(k)) continue;
        if (v !== null && v !== undefined && v !== "") {
          useful.add(k);
        }
      }
    }
    const arr = strip([...useful]);
    return priorityColumns ? reorderColumns(arr, priorityColumns) : arr;
  }, [columns, rows, priorityColumns, hideColumns]);

  const cols = React.useMemo(
    () => [...new Set(columnOrderId ? applyColumnOrder(baseCols, savedOrder) : baseCols)],
    [columnOrderId, baseCols, savedOrder]
  );

  const reorderable = Boolean(columnOrderId);

  const moveColumn = React.useCallback(
    (from: number, to: number) => {
      if (!columnOrderId) return;
      if (to < 0 || to >= cols.length || from === to) return;
      const next = [...cols];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      writeColumnOrder(columnOrderId, next);
      setSavedOrder(next);
    },
    [columnOrderId, cols]
  );
  const { dragIndex, headerProps, takeClick, dropSide } = useColumnDrag(moveColumn);

  const numberSet = React.useMemo(
    () => new Set(numberColumns ?? []),
    [numberColumns]
  );
  const cell = React.useCallback(
    (row: T, c: string) => cellText(row, c, numberSet),
    [numberSet]
  );

  const [scrollRef, edges] = useScrollEdges<HTMLDivElement>([rows.length, cols.length, loading]);

  const isMobile = useIsMobile();
  const mobileFields = React.useMemo<MobileField<T>[]>(
    () =>
      cols.map((c) => ({
        field: c,
        label: getFieldLabel(c, locale),
        text: (row: T) => cell(row, c),
        render: (row: T) => cell(row, c),
      })),
    [cols, cell, locale],
  );

  if (isMobile) {
    if (loading && rows.length === 0) return <SkeletonRows fill={fill} className={className} />;
    return (
      <MobileRecordList<T>
        rows={rows}
        fields={mobileFields}
        summaryFields={
          mobileSummaryColumns
            ? mobileSummaryColumns.filter((c) => cols.includes(c))
            : cols.slice(0, 3)
        }
        getKey={(_row, i) => String(i)}
        onSelect={onRowClick}
        emptyLabel={resolvedEmptyText}
      />
    );
  }

  if (rows.length === 0) {
    if (loading) return <SkeletonRows fill={fill} className={className} />;
    return (
      <div
        className={cn(
          "grid place-items-center px-4 py-8 text-sm text-muted-foreground",
          fill && "min-h-0 flex-1",
          className
        )}
      >
        {resolvedEmptyText}
      </div>
    );
  }

  const isSortable = !!onSortChange;
  function handleSort(field: string) {
    if (!onSortChange) return;
    if (sort?.field === field) {
      onSortChange({ field, direction: sort.direction === "asc" ? "desc" : "asc" });
    } else {
      onSortChange({ field, direction: "desc" });
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    if (!onRowClick || (e.key !== "ArrowDown" && e.key !== "ArrowUp")) return;
    e.preventDefault();
    const cur = selectedIndex ?? -1;
    const next = Math.max(0, Math.min(rows.length - 1, cur + (e.key === "ArrowDown" ? 1 : -1)));
    if (next === cur) return;
    onRowClick(rows[next], next);
    const host = e.currentTarget;
    requestAnimationFrame(() =>
      host.querySelector(`[data-row="${next}"]`)?.scrollIntoView({ block: "nearest" })
    );
  }

  const headShadow = edges.scrolledY
    ? "shadow-[0_1px_0_0_color-mix(in_oklab,var(--foreground)_10%,transparent),0_8px_14px_-10px_color-mix(in_oklab,var(--foreground)_30%,transparent)]"
    : undefined;

  return (
    <div
      className={cn("relative flex min-w-0 max-w-full", fill && "min-h-0 flex-1", className)}
      style={fill ? undefined : { maxHeight }}
    >
      <div
        ref={scrollRef}
        tabIndex={onRowClick ? 0 : undefined}
        onKeyDown={onRowClick ? handleKeyDown : undefined}
        aria-label={onRowClick ? t("dm.table.keyboardHint") : undefined}
        className="min-h-0 min-w-0 flex-1 overflow-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand/40"
      >
        <table className="min-w-max border-collapse text-[0.8125rem] tabular-nums">
          <thead className={cn("sticky top-0 z-10 bg-background transition-shadow", headShadow)}>
            <tr>
              <th className="sticky left-0 z-20 w-12 bg-background py-2.5 pl-4 pr-3 text-left text-[0.6875rem] font-semibold text-muted-foreground">
                #
              </th>
              {cols.map((c, index) => {
                const active = sort?.field === c;
                const label = getFieldLabel(c, locale);
                const side = dropSide(index);
                return (
                  <th
                    key={c}
                    tabIndex={reorderable ? 0 : undefined}
                    onClick={
                      isSortable
                        ? () => {
                            if (takeClick()) return;
                            handleSort(c);
                          }
                        : undefined
                    }
                    {...(reorderable ? headerProps(index) : {})}
                    title={reorderable ? `${c}\n${t("dm.col.reorderHint")}` : c}
                    className={cn(
                      "px-3.5 py-2.5 text-[0.71875rem] font-bold tracking-[0.01em] whitespace-nowrap select-none",
                      isNumericField(c, numberSet) ? "text-right" : "text-left",
                      isSortable && "cursor-pointer hover:bg-foreground/[0.04]",
                      reorderable &&
                        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand/40",
                      dragIndex === index && "opacity-40",
                      active ? "text-foreground" : "text-muted-foreground"
                    )}
                    style={
                      side
                        ? {
                            boxShadow: `inset ${side === "after" ? "-2px" : "2px"} 0 0 0 ${accent.solid}`,
                          }
                        : active
                          ? { boxShadow: `inset 0 -2px 0 0 ${accent.solid}` }
                          : undefined
                    }
                  >
                    <span className="inline-flex items-center gap-1">
                      {label}
                      {isSortable &&
                        (active ? (
                          sort.direction === "asc" ? (
                            <ChevronUp className="size-3" />
                          ) : (
                            <ChevronDown className="size-3" />
                          )
                        ) : (
                          <ChevronsUpDown className="size-3 opacity-30" />
                        ))}
                    </span>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => {
              const selected = selectedIndex === i;
              return (
                <tr
                  key={i}
                  data-row={i}
                  onClick={() => onRowClick?.(row, i)}
                  aria-selected={onRowClick ? selected : undefined}
                  className={cn(
                    "group border-b border-foreground/[0.05] transition-colors",
                    onRowClick && "cursor-pointer",
                    onRowClick && !selected && "hover:bg-foreground/[0.04]"
                  )}
                  style={
                    selected
                      ? {
                          backgroundColor: accent.tint,
                          boxShadow: `inset 3px 0 0 0 ${accent.solid}`,
                        }
                      : undefined
                  }
                >
                  <td className="sticky left-0 z-[1] w-12 bg-background py-2.5 pl-4 pr-3 tabular-nums text-muted-foreground/50 transition-colors group-hover:bg-muted">
                    {i + 1}
                  </td>
                  {cols.map((c) => {
                    const text = cell(row, c);
                    const raw = formatCellTitle(row[c]);
                    return (
                      <td
                        key={c}
                        className={cn(
                          "max-w-[26.25rem] whitespace-normal [overflow-wrap:anywhere] px-3.5 py-2.5",
                          isNumericField(c, numberSet) && "text-right"
                        )}
                        title={text && text !== raw ? `${text} (${raw})` : raw}
                      >
                        {text && STATUS_FIELDS.has(c) ? (
                          <StatusPill label={text} />
                        ) : (
                          text
                        )}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      { }
      <div
        aria-hidden
        className={cn(
          "pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-background to-transparent transition-opacity",
          edges.moreRight ? "opacity-100" : "opacity-0"
        )}
      />
    </div>
  );
}


export function sortRows<T extends Record<string, unknown>>(
  rows: T[],
  sort: SortState | null | undefined
): T[] {
  if (!sort) return rows;
  const { field, direction } = sort;
  const dir = direction === "desc" ? -1 : 1;
  return [...rows].sort((a, b) => {
    const av = a[field];
    const bv = b[field];
    if (av === bv) return 0;
    if (av == null) return 1;
    if (bv == null) return -1;
    if (typeof av === "number" && typeof bv === "number") {
      return (av - bv) * dir;
    }
    return String(av).localeCompare(String(bv), "tr") * dir;
  });
}
