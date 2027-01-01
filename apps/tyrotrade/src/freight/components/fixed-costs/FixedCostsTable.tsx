import * as React from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import Copy01Icon from "@hugeicons/core-free-icons/Copy01Icon";
import FilterIcon from "@hugeicons/core-free-icons/FilterIcon";
import Robot01Icon from "@hugeicons/core-free-icons/Robot01Icon";
import Search01Icon from "@hugeicons/core-free-icons/Search01Icon";
import { ChevronUp, ChevronDown, ChevronsUpDown } from "@/freight/icons";
import { useIsMobile } from "@/hooks/use-mobile";
import { MobileRecordList, type MobileField } from "@/freight/components/common/MobileRecordList";
import { cn } from "@/lib/utils";
import { CellContextMenu, type ContextMenuItem } from "@/freight/components/common/CellContextMenu";
import { categoryLabel, categoryOriginal } from "@/freight/data/expenseCategoryLabels";
import { costCenterLabel, costCenterOriginal } from "@/freight/data/costCenterLabels";
import { invoiceMenuItem } from "@/freight/lib/invoiceAsk";
import { useBrandAccent } from "@/freight/hooks/useBrandAccent";
import { TYRO_CHAT_TONE } from "@/freight/components/layout/TyroChatButton";
import { formatDate, formatNumber } from "@/freight/lib/format";
import { getNumberLocale } from "@/lib/numberLocale";
import { useLocale } from "@/hooks/useLocale";
import type { FixedCostRow } from "@/freight/lib/dataverse/fixedCosts";
import { foldTr, ROW_NUMBER_WIDTH, type FixedCostColumn, type FixedCostField } from "./columns";
import { FixedCostCellAsk, type CellAskTarget } from "./FixedCostCellAsk";

export type { FixedCostField } from "./columns";

const EMPTY_HIGHLIGHT: string[] = [];

const ROW_HEIGHT = 40;
const OVERSCAN = 8;

export interface FixedCostSort {
  field: FixedCostField;
  direction: "asc" | "desc";
}

export function FixedCostsTable({
  rows,
  totalRowCount,
  columns,
  onReorder,
  sort,
  onSortChange,
  highlight = [],
  highlightField = null,
  searchQuery = "",
  onClearSearch,
  onFilterByValue,
  onPickLastMonth,
  emptyText,
}: {
  rows: FixedCostRow[];
  totalRowCount?: number;
  columns: FixedCostColumn[];
  onReorder: (fields: FixedCostField[]) => void;
  sort: FixedCostSort;
  onSortChange: (next: FixedCostSort) => void;
  highlight?: string[];
  highlightField?: FixedCostField | null;
  searchQuery?: string;
  onClearSearch?: () => void;
  onFilterByValue?: (field: FixedCostField, value: string) => void;
  onPickLastMonth?: () => void;
  emptyText: string;
}) {
  const { t } = useLocale();
  const accent = useBrandAccent();
  const [cellAsk, setCellAsk] = React.useState<CellAskTarget | null>(null);
  const isMobile = useIsMobile();
  const [mobileMenu, setMobileMenu] = React.useState<
    { row: FixedCostRow; field: FixedCostField; x: number; y: number } | null
  >(null);

  const mobileFields = React.useMemo<MobileField<FixedCostRow>[]>(
    () =>
      columns.map((c) => ({
        field: c.field,
        label: t(c.labelKey),
        align: c.align,
        text: (row: FixedCostRow) => cellText(row, c.field),
        render: (row: FixedCostRow) =>
          renderCell(
            row,
            c.field,
            !highlightField || highlightField === c.field ? highlight : EMPTY_HIGHLIGHT,
          ),
      })),
    [columns, t, highlight, highlightField],
  );

  const [dragIndex, setDragIndex] = React.useState<number | null>(null);
  const [overIndex, setOverIndex] = React.useState<number | null>(null);
  const suppressClickRef = React.useRef(false);
  const scrollerRef = React.useRef<HTMLDivElement>(null);
  const [view, setView] = React.useState({ start: 0, end: OVERSCAN * 2 + 30 });

  const recomputeView = React.useCallback(() => {
    const sc = scrollerRef.current;
    if (!sc) return;
    const first = Math.floor(sc.scrollTop / ROW_HEIGHT);
    const visible = Math.ceil(sc.clientHeight / ROW_HEIGHT);
    const start = Math.max(0, first - OVERSCAN);
    const end = Math.min(rows.length, first + visible + OVERSCAN);
    setView((v) => (v.start === start && v.end === end ? v : { start, end }));
  }, [rows.length]);

  React.useEffect(() => {
    const sc = scrollerRef.current;
    if (!sc) return;
    recomputeView();
    const onScroll = () => recomputeView();
    sc.addEventListener("scroll", onScroll, { passive: true });
    const ro = new ResizeObserver(recomputeView);
    ro.observe(sc);
    return () => {
      sc.removeEventListener("scroll", onScroll);
      ro.disconnect();
    };
  }, [recomputeView]);

  React.useEffect(() => {
    const sc = scrollerRef.current;
    if (sc) sc.scrollTop = 0;
    setView({ start: 0, end: Math.min(rows.length, OVERSCAN * 2 + 30) });
  }, [rows]);

  const total = React.useMemo(
    () => rows.reduce((sum, r) => sum + r.amountUsd, 0),
    [rows]
  );

  const tableWidth = React.useMemo(
    () => ROW_NUMBER_WIDTH + columns.reduce((w, c) => w + c.width, 0),
    [columns]
  );

  function move(from: number, to: number) {
    if (to < 0 || to >= columns.length || from === to) return;
    const fields = columns.map((c) => c.field);
    const [moved] = fields.splice(from, 1);
    fields.splice(to, 0, moved);
    onReorder(fields);
  }

  function dragPropsFor(index: number) {
    return {
      draggable: true,
      onDragStart: (e: React.DragEvent) => {
        setDragIndex(index);
        e.dataTransfer.effectAllowed = "move";
        e.dataTransfer.setData("text/plain", String(index));
      },
      onDragOver: (e: React.DragEvent) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = "move";
        if (overIndex !== index) setOverIndex(index);
      },
      onDrop: (e: React.DragEvent) => {
        e.preventDefault();
        if (dragIndex !== null) move(dragIndex, index);
        suppressClickRef.current = true;
        setDragIndex(null);
        setOverIndex(null);
      },
      onDragEnd: () => {
        suppressClickRef.current = true;
        setDragIndex(null);
        setOverIndex(null);
      },
      onPointerDown: () => {
        suppressClickRef.current = false;
      },
    };
  }

  function handleSort(field: FixedCostField) {
    if (suppressClickRef.current) {
      suppressClickRef.current = false;
      return;
    }
    if (sort.field === field) {
      onSortChange({ field, direction: sort.direction === "asc" ? "desc" : "asc" });
    } else {
      const numeric = field === "amountUsd" || field === "dayDiff";
      onSortChange({ field, direction: numeric ? "desc" : "asc" });
    }
  }

  function handleHeaderKeyDown(e: React.KeyboardEvent, index: number) {
    if (!e.altKey) return;
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      move(index, index - 1);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      move(index, index + 1);
    }
  }

  if (rows.length === 0) {
    if (searchQuery && (totalRowCount == null || totalRowCount > 0)) {
      return (
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 px-4 py-12 text-center">
          <span className="grid size-10 place-items-center rounded-full bg-foreground/[0.04] text-muted-foreground">
            <HugeiconsIcon icon={Search01Icon} size={20} strokeWidth={2} />
          </span>
          <p className="text-sm text-muted-foreground">
            {
}
            {t("fc.search.noMatch").replace("{query}", () => searchQuery)}
          </p>
          {onClearSearch && (
            <button
              type="button"
              onClick={onClearSearch}
              className="h-8 rounded-full border border-foreground/[0.1] px-3.5 text-[0.75rem] font-medium text-foreground transition-colors hover:bg-foreground/[0.06]"
            >
              {t("fc.search.clear")}
            </button>
          )}
        </div>
      );
    }
    return (
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 px-4 py-12 text-center">
        <p className="text-sm text-muted-foreground">{emptyText}</p>
        {onPickLastMonth && (
          <button
            type="button"
            onClick={onPickLastMonth}
            className="h-8 rounded-full border border-foreground/[0.1] px-3.5 text-[0.75rem] font-medium text-foreground transition-colors hover:bg-foreground/[0.06]"
          >
            {t("fc.date.lastMonth")}
          </button>
        )}
      </div>
    );
  }

  if (isMobile) {
    const menuCol = mobileMenu ? columns.find((c) => c.field === mobileMenu.field) : null;
    const menuValue = mobileMenu ? cellText(mobileMenu.row, mobileMenu.field) : "";
    return (
      <>
      <MobileRecordList<FixedCostRow>
        rows={rows}
        fields={mobileFields}
        summaryFields={["voucher", "category", "costCenter", "amountUsd"]}
        getKey={(row, i) => `${row.voucher}-${row.account}-${i}`}
        onFieldMenu={
          onFilterByValue
            ? (row, field, x, y) => setMobileMenu({ row, field: field as FixedCostField, x, y })
            : undefined
        }
        total={{
          label:
            searchQuery && totalRowCount != null
              ? t("fc.table.totalFiltered")
                  .replace("{count}", formatNumber(rows.length))
                  .replace("{total}", formatNumber(totalRowCount))
              : t("fc.table.total").replace("{count}", formatNumber(rows.length)),
          value: formatUsd(total),
        }}
        emptyLabel={emptyText ?? ""}
      />
      {
}
      {mobileMenu && menuCol && (
        <CellContextMenu
          x={mobileMenu.x}
          y={mobileMenu.y}
          onClose={() => setMobileMenu(null)}
          items={[
            {
              key: "ask",
              label: t("fc.ask.menuAsk"),
              icon: Robot01Icon,
              accent: TYRO_CHAT_TONE.gradient,
              onSelect: () =>
                setCellAsk({
                  label: t(menuCol.labelKey),
                  value: menuValue,
                  x: mobileMenu.x,
                  y: mobileMenu.y + 8,
                }),
            },
            {
              key: "copy",
              label: t("fc.ask.menuCopy"), icon: Copy01Icon,
              done: t("fc.ask.copied"),
              onSelect: () => navigator.clipboard?.writeText(menuValue),
            },
            ...(onFilterByValue && menuValue
              ? [
                  {
                    key: "filter",
                    label: t("fc.ask.menuFilter"),
                    icon: FilterIcon,
                    onSelect: () => onFilterByValue(mobileMenu.field, menuValue),
                  },
                ]
              : []),
            ...invoiceMenuItem({
              voucher: mobileMenu.row.voucher,
              company: mobileMenu.row.companyName,
              t,
            }),
          ]}
        />
      )}
      {cellAsk && <FixedCostCellAsk target={cellAsk} onClose={() => setCellAsk(null)} />}
      </>
    );
  }

  return (
    <>
      <div
        ref={scrollerRef}
        className="relative min-h-0 min-w-0 max-w-full flex-1 overflow-auto bg-[var(--plane-0)]"
      >
        <table
          className="border-collapse table-fixed text-[0.8125rem] tabular-nums"
          style={{ width: tableWidth }}
        >
          {
}
          <colgroup>
            <col style={{ width: ROW_NUMBER_WIDTH }} />
            {columns.map((c) => (
              <col key={c.field} style={{ width: c.width }} />
            ))}
          </colgroup>
          {
}
          {
}
          <thead className="sticky top-0 z-10 [&>tr>th]:bg-[var(--plane-0)]">
            <tr>
              {
}
              <th
                className={cn(
                  "sticky left-0 z-20 bg-[var(--plane-0)] pl-4 pr-3 py-2.5 text-left",
                  "text-[0.75rem] font-semibold tracking-[0.01em] text-brand",
                  "shadow-[inset_0_-1px_0_0_var(--plane-line-strong)]"
                )}
              >
                #
              </th>
              {columns.map((c, index) => {
                const active = sort.field === c.field;
                const isDropTarget =
                  overIndex === index && dragIndex !== null && dragIndex !== index;
                return (
                  <th
                    key={c.field}
                    tabIndex={0}
                    onClick={() => handleSort(c.field)}
                    onKeyDown={(e) => handleHeaderKeyDown(e, index)}
                    title={t("fc.col.reorderHint")}
                    {...dragPropsFor(index)}
                    className={cn(
                      "px-3.5 py-2.5 text-[0.75rem] font-semibold tracking-[0.01em] text-brand",
                      "shadow-[inset_0_-1px_0_0_color-mix(in_oklab,var(--brand-via)_40%,transparent)]",
                      "whitespace-nowrap select-none",
                      "cursor-pointer hover:bg-[color-mix(in_oklab,var(--foreground)_4%,var(--plane-0))]",
                      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand/40",
                      c.align === "right" ? "text-right" : "text-left",
                      active ? "text-foreground" : "text-foreground/[0.55]",
                      dragIndex === index && "opacity-40",
                      active && !isDropTarget && "shadow-[inset_0_-2px_0_0_var(--brand-via)]",
                      isDropTarget &&
                        (dragIndex! < index
                          ? "shadow-[inset_-2px_0_0_0_var(--brand-via)]"
                          : "shadow-[inset_2px_0_0_0_var(--brand-via)]")
                    )}
                  >
                    <span
                      className={cn(
                        "inline-flex items-center gap-1",
                        c.align === "right" && "flex-row-reverse"
                      )}
                    >
                      {t(c.labelKey)}
                      {active ? (
                        sort.direction === "asc" ? (
                          <ChevronUp className="size-3" />
                        ) : (
                          <ChevronDown className="size-3" />
                        )
                      ) : (
                        <ChevronsUpDown className="size-3 opacity-30" />
                      )}
                    </span>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {
}
            {view.start > 0 && (
              <tr aria-hidden style={{ height: view.start * ROW_HEIGHT }}>
                <td colSpan={columns.length + 1} />
              </tr>
            )}
            {rows.slice(view.start, view.end).map((row, offset) => {
              const i = view.start + offset;
              return (
              <tr
                key={`${row.voucher}-${row.account}-${i}`}
                data-fc-voucher={row.voucher}
                data-fc-company={row.companyName}
                className="group border-b border-[var(--plane-line-soft)] [&>td]:transition-colors [&>td]:duration-100 hover:[&>td]:bg-[var(--plane-1)]"
              >
                {
}
                <td className="sticky left-0 z-[1] bg-[var(--plane-0)] pl-4 pr-3 py-2.5 tabular-nums text-foreground/[0.45] transition-colors group-hover:bg-[var(--plane-1)]">
                  {i + 1}
                </td>
                {columns.map((c) => {
                  const text = cellText(row, c.field);
                  return (
                    <td
                      key={c.field}
                      data-value={text}
                      title={
                        (c.field === "category"
                          ? categoryOriginal(row.category)
                          : c.field === "costCenter"
                            ? costCenterOriginal(row.costCenter)
                            : null) ?? text
                      }
                      data-col={c.field}
                      className={cn(
                        "relative px-3.5 py-2.5 truncate whitespace-nowrap",
                        c.align === "right" && "text-right",
                        c.field === "amountUsd" && "font-medium"
                      )}
                    >
                      {renderCell(
                        row,
                        c.field,
                        !highlightField || highlightField === c.field ? highlight : EMPTY_HIGHLIGHT,
                      )}
                    </td>
                  );
                })}
              </tr>
              );
            })}
            {view.end < rows.length && (
              <tr aria-hidden style={{ height: (rows.length - view.end) * ROW_HEIGHT }}>
                <td colSpan={columns.length + 1} />
              </tr>
            )}
          </tbody>
          <tfoot className="sticky bottom-0 z-10 [&>tr>td]:bg-[var(--plane-2)] [&>tr>td]:shadow-[inset_0_1px_0_0_var(--plane-line-strong)]">
            <tr>
              <td className="sticky left-0 z-20 bg-[var(--plane-2)] pl-4 pr-3 py-3" />
              {columns.map((c, idx) => (
                <td
                  key={c.field}
                  className={cn(
                    "px-3.5 py-3 align-middle whitespace-nowrap",
                    c.field === "amountUsd"
                      ? "text-[0.9375rem] font-bold tracking-[-0.012em]"
                      : "text-[0.625rem] font-bold uppercase tracking-[0.14em] text-foreground/[0.55]",
                    c.align === "right" && "text-right",
                    c.field === "amountUsd" && "text-foreground"
                  )}
                >
                  {
}
                  {(() => {
                    const countLabel =
                      searchQuery && totalRowCount != null
                        ? t("fc.table.totalFiltered")
                            .replace("{count}", formatNumber(rows.length))
                            .replace("{total}", formatNumber(totalRowCount))
                        : t("fc.table.total").replace("{count}", formatNumber(rows.length));
                    if (c.field === "amountUsd") {
                      return (
                        <>
                          {idx === 0 && (
                            <span className="mr-2 font-medium text-muted-foreground">
                              {countLabel}
                            </span>
                          )}
                          {formatUsd(total)}
                        </>
                      );
                    }
                    return idx === 0 ? countLabel : "";
                  })()}
                </td>
              ))}
            </tr>
          </tfoot>
        </table>

        <CellContextMenuHost
          scrollerRef={scrollerRef}
          columns={columns}
          onAsk={setCellAsk}
          extraItems={(ctx) => invoiceMenuItem({ voucher: ctx.voucher, company: ctx.company, t })}
          onFilterByValue={
            onFilterByValue
              ? (field, value) => onFilterByValue(field as FixedCostField, value)
              : undefined
          }
        />
      </div>

      {cellAsk && (
        <FixedCostCellAsk target={cellAsk} onClose={() => setCellAsk(null)} />
      )}
    </>
  );
}


const LONG_PRESS_MS = 450;

export function CellContextMenuHost({
  scrollerRef,
  columns,
  onAsk,
  onFilterByValue,
  filterableFields,
  extraItems,
}: {
  scrollerRef: React.RefObject<HTMLDivElement | null>;
  columns: readonly { field: string; labelKey: string }[];
  onAsk: (target: CellAskTarget) => void;
  onFilterByValue?: (field: string, value: string) => void;
  filterableFields?: ReadonlySet<string>;
  extraItems?: (ctx: {
    field: string;
    value: string;
    costCenter?: string;
    voucher?: string;
    company?: string;
  }) => ContextMenuItem[];
}) {
  const { t } = useLocale();
  const suppressContextRef = React.useRef(false);
  const [menu, setMenu] = React.useState<
    {
      x: number;
      y: number;
      field: string;
      value: string;
      costCenter?: string;
      voucher?: string;
      company?: string;
    } | null
  >(null);

  React.useEffect(() => {
    const sc = scrollerRef.current;
    if (!sc) return;
    const host: HTMLDivElement = sc;
    host.dataset.fcLongpress = "";

    function openAt(td: HTMLTableCellElement, x: number, y: number) {
      const row = td.closest<HTMLElement>("[data-fc-voucher]");
      setMenu({
        x,
        y,
        field: td.dataset.col ?? "",
        value: td.dataset.value ?? td.getAttribute("title") ?? "",
        costCenter: td.closest<HTMLElement>("[data-fc-cost-center]")?.dataset.fcCostCenter,
        voucher: row?.dataset.fcVoucher,
        company: row?.dataset.fcCompany,
      });
    }

    function cellAt(target: EventTarget | null) {
      const el = target as HTMLElement | null;
      const td = el?.closest?.("td[data-col]") as HTMLTableCellElement | null;
      return td && host.contains(td) ? td : null;
    }

    function onContext(e: MouseEvent) {
      const td = cellAt(e.target);
      if (!td) return;
      e.preventDefault();
      if (suppressContextRef.current) {
        suppressContextRef.current = false;
        return;
      }
      openAt(td, e.clientX, e.clientY);
    }

    let timer: number | null = null;
    let startX = 0;
    let startY = 0;
    let startCell: HTMLTableCellElement | null = null;

    function cancelPress() {
      if (timer !== null) {
        window.clearTimeout(timer);
        timer = null;
      }
      startCell = null;
    }

    function onPointerDown(e: PointerEvent) {
      if (e.pointerType === "mouse") return;
      const td = cellAt(e.target);
      if (!td) return;
      startX = e.clientX;
      startY = e.clientY;
      startCell = td;
      timer = window.setTimeout(() => {
        timer = null;
        if (!startCell) return;
        suppressContextRef.current = true;
        navigator.vibrate?.(10);
        openAt(startCell, startX, startY);
        startCell = null;
      }, LONG_PRESS_MS);
    }

    function onPointerMove(e: PointerEvent) {
      if (timer === null) return;
      if (Math.abs(e.clientX - startX) > 10 || Math.abs(e.clientY - startY) > 10) cancelPress();
    }

    host.addEventListener("contextmenu", onContext);
    host.addEventListener("pointerdown", onPointerDown);
    host.addEventListener("pointermove", onPointerMove);
    host.addEventListener("pointerup", cancelPress);
    host.addEventListener("pointercancel", cancelPress);
    host.addEventListener("scroll", cancelPress, { passive: true });
    return () => {
      cancelPress();
      delete host.dataset.fcLongpress;
      host.removeEventListener("contextmenu", onContext);
      host.removeEventListener("pointerdown", onPointerDown);
      host.removeEventListener("pointermove", onPointerMove);
      host.removeEventListener("pointerup", cancelPress);
      host.removeEventListener("pointercancel", cancelPress);
      host.removeEventListener("scroll", cancelPress);
    };
  }, [scrollerRef]);

  const menuCol = menu ? columns.find((c) => c.field === menu.field) : null;
  const closeMenu = React.useCallback(() => setMenu(null), []);
  const menuNode =
    menu && menuCol ? (
      <CellContextMenu
        x={menu.x}
        y={menu.y}
        onClose={closeMenu}
        items={[
          {
            key: "ask",
            label: t("fc.ask.menuAsk"),
            icon: Robot01Icon,
            accent: TYRO_CHAT_TONE.gradient,
            onSelect: () =>
              onAsk({ label: t(menuCol.labelKey), value: menu.value, x: menu.x, y: menu.y + 8 }),
          },
          {
            key: "copy",
            label: t("fc.ask.menuCopy"), icon: Copy01Icon,
            done: t("fc.ask.copied"),
            onSelect: () => navigator.clipboard?.writeText(menu.value),
          },
          ...(onFilterByValue &&
          menu.value &&
          (!filterableFields || filterableFields.has(menu.field))
            ? [
                {
                  key: "filter",
                  label: t("fc.ask.menuFilter"),
                  icon: FilterIcon,
                  onSelect: () => onFilterByValue(menu.field as FixedCostField, menu.value),
                },
              ]
            : []),
          ...(extraItems?.(menu) ?? []),
        ]}
      />
    ) : null;

  return menuNode;
}

export function cellText(row: FixedCostRow, field: FixedCostField): string {
  const value = row[field];
  if (field === "category") return categoryLabel(value as string);
  if (field === "costCenter") return costCenterLabel(value as string);
  if (field === "amountUsd") return formatUsd(value as number);
  if (field === "invoiceDate" || field === "createdDate") {
    return value ? formatDate(String(value)) : "";
  }
  if (field === "dayDiff") return formatNumber(value as number);
  return String(value ?? "").trim();
}

export function renderCell(
  row: FixedCostRow,
  field: FixedCostField,
  highlight: string[]
): React.ReactNode {
  const text = cellText(row, field);
  if (text === "") return <span className="text-muted-foreground/50">—</span>;
  if (highlight.length === 0) return text;
  return <HighlightedText text={text} tokens={highlight} />;
}

export function HighlightedText({ text, tokens }: { text: string; tokens: string[] }) {
  const accent = useBrandAccent();
  const folded = foldTr(text);
  if (folded.length !== text.length) return <>{text}</>;

  const ranges: Array<[number, number]> = [];
  for (const tk of tokens) {
    let idx = 0;
    while ((idx = folded.indexOf(tk, idx)) !== -1) {
      ranges.push([idx, idx + tk.length]);
      idx += tk.length;
    }
  }
  if (ranges.length === 0) return <>{text}</>;

  ranges.sort((a, b) => a[0] - b[0]);
  const merged: Array<[number, number]> = [];
  for (const r of ranges) {
    const last = merged[merged.length - 1];
    if (last && r[0] <= last[1]) last[1] = Math.max(last[1], r[1]);
    else merged.push([r[0], r[1]]);
  }

  const out: React.ReactNode[] = [];
  let pos = 0;
  merged.forEach(([start, end], i) => {
    if (start > pos) out.push(text.slice(pos, start));
    out.push(
      <mark
        key={i}
        className="rounded-[0.1875rem] px-px text-inherit"
        style={{ background: accent.tint }}
      >
        {text.slice(start, end)}
      </mark>
    );
    pos = end;
  });
  if (pos < text.length) out.push(text.slice(pos));
  return <>{out}</>;
}

function formatUsd(n: number): string {
  return new Intl.NumberFormat(getNumberLocale(), {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(n);
}

export function sortFixedCostRows(
  rows: FixedCostRow[],
  sort: FixedCostSort
): FixedCostRow[] {
  const dir = sort.direction === "desc" ? -1 : 1;
  return [...rows].sort((a, b) => {
    const av = a[sort.field];
    const bv = b[sort.field];
    if (typeof av === "number" && typeof bv === "number") return (av - bv) * dir;
    return String(av ?? "").localeCompare(String(bv ?? ""), "tr") * dir;
  });
}
