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
  /** Field names rendered as columns. If undefined, auto-discovered from data. */
  columns?: string[];
  /** Optional best-practice ordering hint — listed fields go first when
   *  auto-discovering columns; the rest follow in discovery order. */
  priorityColumns?: readonly string[];
  /**
   * Telefondaki kartın KAPALI hâlinde görünecek alanlar (ilki solda,
   * sonuncusu sağda). Verilmezse ilk üç kolon kullanılır. Kolon kümesinin
   * kendisi değişmez, yalnız özetin seçimi.
   */
  mobileSummaryColumns?: readonly string[];
  /** Click handler when a row is clicked */
  onRowClick?: (row: T, index: number) => void;
  /** Currently selected row index (for highlight) */
  selectedIndex?: number | null;
  /** Empty state text */
  emptyText?: string;
  /**
   * Satırlar yolda: boş durum metni yerine içeriğin yerini tutan iskelet
   * çizilir. "Yükleniyor" ile "bu projede satır yok" ayrı durumlar.
   */
  loading?: boolean;
  /** Max height before vertical scroll */
  maxHeight?: string;
  /**
   * Kalan alanı doldur (esnek bir kabın içinde) — sabit `maxHeight` yerine.
   * Tahmin edilen bir vh tavanı, geniş ekranda panelin altında ölü alan
   * bırakıyordu; `fill` verildiğinde yükseklik kabın kendisinden gelir.
   */
  fill?: boolean;
  /** Active sort (controlled). When set, header click toggles `direction`. */
  sort?: SortState | null;
  /** Sort change handler — when omitted, headers are not clickable. */
  onSortChange?: (next: SortState) => void;
  /**
   * GİZLENEN kolonlar — veri çekilmeye ve satırda durmaya devam eder,
   * yalnızca tabloda çizilmez. Kolon keşfi (boş kolonu gösterme) sürer.
   */
  hideColumns?: readonly string[];
  /**
   * ONDALIK ÖLÇÜ kolonları (miktar, birim fiyat). Dataverse'in sabit
   * basamaklı `FormattedValue`'su yok sayılır, ham sayı arayüzün diliyle
   * dolgusuz basılır. Kimlik taşıyan sayılar (RecId) buraya KONMAZ.
   * Her tabloda geçerli ölçü ve tutar alanları `cellFormat.ts`'te.
   */
  numberColumns?: readonly string[];
  /**
   * Kolon sırasını kullanıcının sürükleyebilmesi için kalıcılık kimliği
   * (tablo başına). Verilmezse sıralama kapalı kalır — her tablonun kendi
   * alan kümesi var, ortak bir anahtar birinin düzenini diğerine bulaştırır.
   */
  columnOrderId?: string;
  className?: string;
}

/**
 * Generic Dataverse rows table.
 *
 * - Auto-discovers columns from the rows when `columns` is undefined.
 * - Hücre metni `cellText` (tutar, ölçü, tarih, biçimli değer sırası).
 * - Horizontal scroll for wide schemas; başlık gölgesi ve sağ kenar solması
 *   yalnız içerik gerçekten kaydığında.
 * - Seçim varken ↑ ↓ ile satırdan satıra geçilir (hareketsiz: sık yapılan iş).
 *
 * Vertical-scroll-only (no virtualization yet — fine up to a few thousand rows).
 */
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
  const [dragIndex, setDragIndex] = React.useState<number | null>(null);
  const [overIndex, setOverIndex] = React.useState<number | null>(null);
  // Sürükleme bittikten sonra tarayıcı başlığa fazladan bir `click` yollar;
  // o click sıralamayı değiştirmesin diye tek seferlik bastırma. Bayrak her
  // yeni `pointerdown`'da sıfırlanır, yoksa sonraki gerçek tıklama da yutulur.
  const suppressClickRef = React.useRef(false);

  // Tablo değişince (sekme geçişi) o tablonun kendi kaydını oku.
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

    // Tek geçiş: en az bir satırda dolu olan alanlar. Hiç doldurulmamış
    // opsiyonel alanlar tabloyu kalabalıklaştırmasın; 0 ve false geçerli değer.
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

  // Kullanıcının sırası en son uygulanır: keşif/priority düzeni taban,
  // sürükleyerek kurduğu düzen onun üstünde.
  const cols = React.useMemo(
    // Tekilleştirme: gemi planında IMO iki kaynaktan geliyor ve kolon iki kez çiziliyordu.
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
    // Bu tablolar 20+ kolon taşıyabiliyor; telefonda ızgara yerine kart listesi.
    if (loading && rows.length === 0) return <SkeletonRows fill={fill} className={className} />;
    return (
      <MobileRecordList<T>
        rows={rows}
        fields={mobileFields}
        // Yalnız GERÇEKTEN çizilen kolonlar: gizlenen kolonu özet diriltmesin.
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

  // Seçim varken ↑ ↓: bir sonraki satırı seçer ve görünür tutar. Animasyon
  // yok — klavyeyle yapılan iş günde yüzlerce kez tekrarlanır.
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
      // `min-w-0 max-w-full` yatay kaydırmayı kabın içinde tutar; yoksa
      // `min-w-max` tablo esnek ebeveynleri ve sayfayı genişletir.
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
                const isDropTarget =
                  overIndex === index && dragIndex !== null && dragIndex !== index;
                return (
                  <th
                    key={c}
                    tabIndex={reorderable ? 0 : undefined}
                    onClick={
                      isSortable
                        ? () => {
                            // Sürüklemenin ardından gelen sahte tıklama sıralamayı değiştirmesin.
                            if (suppressClickRef.current) {
                              suppressClickRef.current = false;
                              return;
                            }
                            handleSort(c);
                          }
                        : undefined
                    }
                    onKeyDown={
                      reorderable
                        ? (e) => {
                            // Dokunmatikte HTML5 sürükleme çalışmaz; Alt + ← → ile taşınır.
                            if (!e.altKey) return;
                            if (e.key === "ArrowLeft") {
                              e.preventDefault();
                              moveColumn(index, index - 1);
                            } else if (e.key === "ArrowRight") {
                              e.preventDefault();
                              moveColumn(index, index + 1);
                            }
                          }
                        : undefined
                    }
                    {...(reorderable
                      ? {
                          draggable: true,
                          onDragStart: (e: React.DragEvent) => {
                            setDragIndex(index);
                            e.dataTransfer.effectAllowed = "move";
                            // Firefox bir yük olmadan sürüklemeyi başlatmaz.
                            e.dataTransfer.setData("text/plain", String(index));
                          },
                          onDragOver: (e: React.DragEvent) => {
                            e.preventDefault();
                            e.dataTransfer.dropEffect = "move";
                            if (overIndex !== index) setOverIndex(index);
                          },
                          onDrop: (e: React.DragEvent) => {
                            e.preventDefault();
                            if (dragIndex !== null) moveColumn(dragIndex, index);
                            suppressClickRef.current = true;
                            setDragIndex(null);
                            setOverIndex(null);
                          },
                          onDragEnd: () => {
                            suppressClickRef.current = true;
                            setDragIndex(null);
                            setOverIndex(null);
                          },
                          // pointerdown dragstart'tan önce gelir: normal
                          // tıklamada bayrak temizlenir, sürüklemede dragend
                          // onu tekrar kaldırır.
                          onPointerDown: () => {
                            suppressClickRef.current = false;
                          },
                        }
                      : {})}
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
                      // Sürüklerken kolonun nereye gideceği, sıralama çizgisinden acil.
                      isDropTarget
                        ? {
                            boxShadow: `inset ${dragIndex! < index ? "-2px" : "2px"} 0 0 0 ${accent.solid}`,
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
                        // Uzun değer SARAR, kırpılmaz: proje adının ayırt edici
                        // kısmı çoğu zaman sonundadır. Tavan 420px, iki satır.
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
      {/* Sağda görünmeyen kolon kaldıkça kenar solar; sona gelince kalkar. */}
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

/* ─────────── Sorting helper ─────────── */

/**
 * Apply a SortState to a row array. Pure — returns a new sorted array,
 * doesn't mutate input. ISO date strings, numbers, and free strings sort
 * naturally; nulls go to the end regardless of direction.
 */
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
