import * as React from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import type { IconSvgElement } from "@hugeicons/react";
import Alert02Icon from "@hugeicons/core-free-icons/Alert02Icon";
import Calculator01Icon from "@hugeicons/core-free-icons/Calculator01Icon";
import InformationCircleIcon from "@hugeicons/core-free-icons/InformationCircleIcon";
import TargetDollarIcon from "@hugeicons/core-free-icons/TargetDollarIcon";
import { RichTooltip } from "@/freight/components/common/RichTooltip";
import { ChevronDown, ChevronUp, ChevronsUpDown } from "@/freight/icons";
import { useIsMobile } from "@/hooks/use-mobile";
import { MobileTotalBar } from "@/freight/components/common/MobileTotalBar";
import { useHorizontalOverflow } from "@/freight/components/fixed-costs/useHorizontalOverflow";
import {
  useGroupedHeader,
  sortSiblings,
  type GroupSort,
  type GroupedColumn,
} from "@/freight/components/fixed-costs/groupedColumns";
import { CellContextMenuHost, HighlightedText } from "@/freight/components/fixed-costs/FixedCostsTable";
import { FixedCostCellAsk, type CellAskTarget } from "@/freight/components/fixed-costs/FixedCostCellAsk";
import { monthLabel } from "@/freight/lib/dataverse/budgetCosts";
import { categoryLabel, categoryOriginal } from "@/freight/data/expenseCategoryLabels";
import type {
  BudgetTree,
  BudgetCenterNode,
  BudgetCategoryNode,
} from "@/freight/lib/selectors/budgetGroups";
import { formatCurrency, formatDate, formatNumber } from "@/freight/lib/format";
import { formatCurrencyParts } from "@/freight/lib/currencyParts";
import { CenterChip } from "@/freight/components/fixed-costs/CenterChip";
import { groupByParent } from "@/freight/data/costCenterGroups";
import { useLocale } from "@/hooks/useLocale";
import { variantKey, type FcLabelVariant } from "@/freight/components/fixed-costs/plannedLabels";
import { cn } from "@/lib/utils";

/**
 * Bütçe planı — MALİ YIL bandı → MALİYET MERKEZİ satırı → kategori → ay.
 *
 * Düz liste hâlinde aynı merkez ekranda 48 kez tekrarlıyordu (4 kategori ×
 * 12 ay) ve "bu merkeze ne ayırdık" sorusu ancak kafadan toplayarak
 * cevaplanıyordu. Ağaç, sorunun sorulduğu düzeyde cevap verir; ay kırılımı
 * açıldığında görünür.
 *
 * ⚠️ YILLIK BÜTÇE kolonu her kademede TEKİLLEŞTİRİLMİŞ toplamdır (kaynak
 * alan planın her aylık satırında tekrar ediyor). AY satırlarında bilerek
 * BOŞ bırakılır: tek bir ayın yanında duran yıllık rakam, tuzağın davet
 * ettiği yanlış okumanın ta kendisi.
 */

/** Ray modülü girintiyi dört kademede 64px'e çıkardığı için ada kalan
 *  alan telafi edilir. */
const LABEL_MIN = 340;
/** Etiket kolonunun payı; kalanı öteki kolonlar EŞİT böler (P&L ile aynı). */
const LABEL_PCT = 34;
const SCOPE_W = 220;
const MONEY_W = 160;

/** Etiketten SONRAKİ kolonlar — sırası kullanıcınındır. Etiket (ağacın
 *  omurgası) listede yok ve yerinde kalır. */
/** Açıklama kolonu — serbest metin, para kolonlarından geniş. */
const DESC_W = 260;

export const BUDGET_TREE_COLUMNS: readonly GroupedColumn[] = [
  { field: "scope", labelKey: "fc.budget.col.scope", width: SCOPE_W },
  { field: "periodBudgetUsd", labelKey: "fc.budget.col.period", width: MONEY_W, align: "right" },
  { field: "annualBudgetUsd", labelKey: "fc.budget.col.annual", width: MONEY_W, align: "right" },
];

/**
 * Planlanan sekmesinin kolonları — ALANLAR aynı, tutar kolonunun ETİKETİ
 * farklı: orada "Dönem Bütçesi" yazmak yanlış, o tutar bir bütçe değil bir
 * plan. Aynı `field` adları korunuyor ki ağaç, sıralama, sürükle-bırak ve
 * Excel çıktısı tek kod üzerinden çalışsın.
 */
const PLANNED_TREE_LABELS: Record<string, string> = {
  periodBudgetUsd: "fc.planned.col.period",
  annualBudgetUsd: "fc.planned.col.annual",
};
export const PLANNED_TREE_COLUMNS: readonly GroupedColumn[] = [
  ...BUDGET_TREE_COLUMNS.map((c) =>
    PLANNED_TREE_LABELS[c.field] ? { ...c, labelKey: PLANNED_TREE_LABELS[c.field] } : c,
  ),
  /* ⚠️ YALNIZ Projected sekmesinde. Açıklama satır BAŞINA yazılıyor, yani
     ağacın ay yaprağıyla 1:1; üst kademelerde (kategori · merkez · yıl)
     hücre BOŞ kalır, çünkü orada birden çok kaydın notunu tek hücrede
     birleştirmek okuyana ait olmadığı bir satırın açıklamasını
     gösterirdi. Bütçe sekmesinde kolon HİÇ çizilmez: o entity'de not
     yıllık plan satırında duruyor ve 12 ayın hepsi aynı metni taşırdı. */
  { field: "description", labelKey: "fc.planned.col.description", width: DESC_W },
];

/** `scope` bir SAYAÇtır ("4 kategori · 12 ay"), sıralanabilir bir büyüklük
 *  değil — kademeden kademeye farklı şeyi sayar. Sıralamada sayısal
 *  davranan yalnız iki tutar kolonu. */
const BUDGET_NUMERIC: ReadonlySet<string> = new Set(["periodBudgetUsd", "annualBudgetUsd"]);

/** Ağacın belgelenmiş varsayılanı: her kademede TUTAR AZALAN. */
const BUDGET_DEFAULT_SORT: GroupSort = { field: "periodBudgetUsd", direction: "desc" };

/** Kolon başlığı — P&L tablosuyla BİREBİR aynı kaş. */
/**
 * Kolon başlığı (istek üzerine, 2026-08-31).
 *
 * ZEMİN TEMA RENGİ DEĞİL, TABLONUN KENDİ YÜZEYİ (`--plane-0`). Renk
 * zeminden MÜREKKEBE taşındı: başlıklar marka tonunda ve yarı kalın,
 * zemin sade. Dolgulu bir başlık bandı tabloyu bir "araç çubuğu" gibi
 * gösteriyordu; oysa bu bir rapor ve ekrandaki en koyu şey rakamlar
 * olmalı — başlık onları adlandırır, onlarla yarışmaz.
 *
 * ⚠️ `text-brand` (= `--brand-text`), `--brand-via` DEĞİL: ilki paletin
 * METİN için ayarlanmış tonu, ikincisi çizgi/dolgu tonudur ve açık zemin
 * üstünde bazı paletlerde okunmuyor.
 *
 * ⚠️ ZEMİN OPAK KALMAK ZORUNDA: başlık YAPIŞKAN, altından kayan satırlar
 * içinden geçmemeli. `--plane-0` = `--card`, opak.
 */
const TH =
  "px-3.5 py-3 text-[0.75rem] font-semibold tracking-[0.01em] text-brand whitespace-nowrap";

/** Süzülebilen alanlar — üst filtre barındaki kapsam seçeneklerinin
 *  aynısı (`BUDGET_COLUMNS`). Tutarlar dışarıda: ağaçtaki her rakam bir
 *  TOPLAM, hiçbir plan satırında birebir karşılığı yok. */
const BUDGET_FILTERABLE: ReadonlySet<string> = new Set([
  "costCenter",
  "category",
  "monthLabel",
  "fiscalPeriod",
]);

export function BudgetGroupTable({
  tree,
  singleMonth,
  highlight,
  emptyText,
  onPickLastMonth,
  searchQuery,
  onClearSearch,
  onFilterByValue,
  columns,
  onReorder,
  variant = "budget",
}: {
  tree: BudgetTree;
  /** Pencere tek takvim ayıysa kolon "Aylık Bütçe", değilse "Dönem
   *  Bütçesi" der — üç aylık bir seçimde "Aylık Bütçe" başlığının altında
   *  üç ayın toplamı duruyordu. */
  singleMonth: boolean;
  highlight: string[];
  emptyText: string;
  onPickLastMonth?: () => void;
  searchQuery?: string;
  onClearSearch?: () => void;
  /** Hücrenin sağ tık menüsündeki "Bu değere göre filtrele". */
  onFilterByValue?: (field: string, value: string) => void;
  /** Etiketten sonraki kolonlar, kullanıcının sırasıyla. */
  columns: readonly GroupedColumn[];
  onReorder: (fields: string[]) => void;
  /**
   * Hangi sekme çiziyor — ETİKETLERİ belirler, davranışı değil.
   * Planlanan sekmesinde tutar kolonları "bütçe" değil "planlanan" der;
   * sözlük plannedLabels.ts'te.
   */
  variant?: FcLabelVariant;
}) {
  const { t, locale } = useLocale();
  const tv = React.useCallback(
    (key: string) => t(variantKey(variant, key)),
    [t, variant],
  );
  const isMobile = useIsMobile();
  const scrollerRef = React.useRef<HTMLDivElement>(null);
  // Yapışkan kimlik kolonu YALNIZCA tablo yatayda taşarken; sebebi
  // `useHorizontalOverflow` başlığında yazılı.
  const stuck = useHorizontalOverflow(scrollerRef);
  // Zemin tablonun KENDİ düzlemi — yapışkan hücrenin dikişi yapısal
  // olarak imkânsız.
  const stickyCell = stuck ? "sticky left-0 z-[1] bg-[var(--plane-0)]" : "";

  /* ── Sağ tık menüsü ── */
  const cellColumns = React.useMemo(
    () => [
      { field: "fiscalPeriod", labelKey: "fc.budget.col.fiscalPeriod" },
      { field: "costCenter", labelKey: "fc.budget.col.costCenter" },
      { field: "category", labelKey: "fc.budget.col.category" },
      { field: "monthLabel", labelKey: "fc.budget.col.month" },
      {
        field: "monthlyBudgetUsd",
        labelKey: variantKey(
          variant,
          singleMonth ? "fc.budget.col.monthly" : "fc.budget.col.period",
        ),
      },
      {
        field: "annualBudgetUsd",
        labelKey: variantKey(variant, "fc.budget.col.annual"),
      },
      /* Sağ tık menüsü açıklamayı da tanısın (kopyala / TYRO'ya sor).
         Bütçe sekmesinde böyle bir hücre hiç çizilmiyor, fazladan girdi
         zararsız. */
      { field: "description", labelKey: "fc.planned.col.description" },
    ],
    [singleMonth, variant],
  );
  const [cellAsk, setCellAsk] = React.useState<CellAskTarget | null>(null);

  /* ── Sıralama: her kademede kendi kardeşleri arasında ── */
  const [sort, setSort] = React.useState<GroupSort>(BUDGET_DEFAULT_SORT);
  const { dragIndex, dragPropsFor, keyDownFor, handleSort, dropEdgeClass } = useGroupedHeader({
    columns,
    onReorder,
    sort,
    onSortChange: setSort,
    numericFields: BUDGET_NUMERIC,
  });

  const sortedTree = React.useMemo(() => {
    // `scope` bir sayaç kolonu: tıklanırsa kademenin KENDİ sayısına göre
    // sıralanır (merkezde kategori sayısı, kategoride ay sayısı).
    const num = (n: object, count: number) =>
      sort.field === "scope"
        ? count
        : ((n as unknown as Record<string, number | null>)[sort.field] ?? null);
    const dir = sort.direction;
    return {
      ...tree,
      years: sortSiblings(
        tree.years.map((y) => ({
          ...y,
          centers: sortSiblings(
            y.centers.map((c) => ({
              ...c,
              categories: sortSiblings(
                c.categories.map((cat) => ({
                  ...cat,
                  months: sortSiblings(
                    cat.months,
                    (m) =>
                      sort.field === "label"
                        ? m.monthKey
                        : sort.field === "annualBudgetUsd"
                          ? null
                          : m.monthlyBudgetUsd,
                    dir,
                    locale,
                  ),
                })),
                // Alfabetik sıralama EKRANDAKİ ada göre (bkz. PnlGroupTable).
                (cat) =>
                  sort.field === "label"
                    ? categoryLabel(cat.category)
                    : num(cat, cat.months.length),
                dir,
                locale,
              ),
            })),
            (c) => (sort.field === "label" ? c.costCenter : num(c, c.categories.length)),
            dir,
            locale,
          ),
        })),
        (y) => (sort.field === "label" ? y.fiscalPeriod : num(y, y.centers.length)),
        dir,
        locale,
      ),
    };
  }, [tree, sort, locale]);

  // Mali yıl bandı VARSAYILAN AÇIK (genelde tek yıl var, kapalı açılsaydı
  // sayfa boş görünürdü); merkezler varsayılan KAPALI.
  const [closedYears, setClosedYears] = React.useState<Set<string>>(() => new Set());
  const [openCenters, setOpenCenters] = React.useState<Set<string>>(() => new Set());
  const [openCats, setOpenCats] = React.useState<Set<string>>(() => new Set());
  /** Üst merkez (TRADING CO) açma durumu. Anahtar YIL + GRUP: aynı grup
   *  iki mali yılda birden görünebilir ve birini açmak ötekini açmamalı. */
  const [openGroups, setOpenGroups] = React.useState<Set<string>>(() => new Set());

  /** AKORDİYON — aynı anda TEK maliyet merkezi açık (gerekçesi
   *  `PnlGroupTable`'da yazılı). Yıl bandı ve kategoriler bunun DIŞINDA:
   *  yıl zaten tek, kategoriler ise bir merkezin İÇİNDE ve orada birden
   *  fazlasını yan yana okumak işin kendisi. */
  const toggleCenter = React.useCallback((key: string) => {
    setOpenCenters((prev) => (prev.has(key) ? new Set<string>() : new Set([key])));
  }, []);

  const toggle = React.useCallback(
    (set: React.Dispatch<React.SetStateAction<Set<string>>>, key: string) => {
      set((prev) => {
        const next = new Set(prev);
        if (next.has(key)) next.delete(key);
        else next.add(key);
        return next;
      });
    },
    [],
  );

  /** Sayıya göre tekil/çoğul anahtar. Türkçe'de iki metin aynıdır (rakamdan
   *  sonra çoğul eki almaz), İngilizce'de "1 categories" yazıyordu. */
  const plural = React.useCallback(
    (n: number, key: string) => t(n === 1 ? `${key}One` : key).replace("{n}", formatNumber(n)),
    [t],
  );

  if (tree.years.length === 0) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 py-14 text-center">
        <p className="text-[0.8125rem] text-muted-foreground">
          {searchQuery ? t("fc.search.noMatch").replace("{q}", searchQuery) : emptyText}
        </p>
        <div className="flex items-center gap-2">
          {searchQuery && onClearSearch && (
            <button
              type="button"
              onClick={onClearSearch}
              className="rounded-full border border-foreground/[0.12] px-3 py-1.5 text-[0.75rem] font-medium transition hover:bg-foreground/[0.05]"
            >
              {t("fc.search.clear")}
            </button>
          )}
          {!searchQuery && onPickLastMonth && (
            <button
              type="button"
              onClick={onPickLastMonth}
              className="rounded-full border border-foreground/[0.12] px-3 py-1.5 text-[0.75rem] font-medium transition hover:bg-foreground/[0.05]"
            >
              {t("fc.date.lastMonth")}
            </button>
          )}
        </div>
      </div>
    );
  }

  const label = (text: string) =>
    highlight.length > 0 ? <HighlightedText text={text} tokens={highlight} /> : text;

  if (isMobile) {
    return (
      <BudgetGroupCards
        tree={tree}
        variant={variant}
        closedYears={closedYears}
        openCenters={openCenters}
        onToggleYear={(k) => toggle(setClosedYears, k)}
        onToggleCenter={toggleCenter}
        label={label}
        plural={plural}
      />
    );
  }

  return (
    <div
      ref={scrollerRef}
      className="relative min-h-0 min-w-0 max-w-full flex-1 overflow-auto bg-[var(--plane-0)]"
    >
      <table
        // `h-full` DOLGU SATIRIYLA birlikte çalışır (aşağıda): toplam
        // satırı panelin dibine yapışsın diye.
        className="h-full border-collapse table-fixed text-[0.8125rem] tabular-nums"
        style={{
          width: "100%",
          minWidth: LABEL_MIN + columns.reduce((w, c) => w + c.width, 0),
        }}
      >
        <colgroup>
          {/* YÜZDE, sabit piksel DEĞİL — P&L tablosuyla aynı karar: artan
              genişlik etiket kolonuna yığılmasın, kolonlar eşit paylaşsın. */}
          <col style={{ width: `${LABEL_PCT}%`, minWidth: LABEL_MIN }} />
          {columns.map((c) => (
            <col key={c.field} style={{ width: `${(100 - LABEL_PCT) / columns.length}%` }} />
          ))}
        </colgroup>
        {/* Zemin ve ayırıcı çizgi HÜCREDE: tablo boyama sırası satır
            grubu → satır → hücre; hücre opak zemin aldığı an `<thead>`e
            verilen inset gölge onun ALTINDA kalıp görünmez olur. */}
        <thead className="sticky top-0 z-10">
          <tr>
            {/* ETİKET KOLONU sıralanabilir ama SÜRÜKLENEMEZ: ağacın
                omurgası (chevron'lar, girinti rayları, yapışkan kimlik). */}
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
                <span lang={locale}>{t("fc.budget.col.group")}</span>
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
                    "bg-[var(--plane-0)] shadow-[inset_0_-1px_0_0_color-mix(in_oklab,var(--brand-via)_40%,transparent)]",
                    "cursor-pointer select-none hover:bg-[color-mix(in_oklab,var(--foreground)_4%,var(--plane-0))]",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand/40",
                    c.align === "right" ? "text-right" : "text-left",
                    dragIndex === index && "opacity-40",
                    active && !edge && "text-foreground shadow-[inset_0_-2px_0_0_var(--brand-via)]",
                    edge,
                  )}
                >
                  <BudgetHeadLabel
                    field={c.field}
                    singleMonth={singleMonth}
                    locale={locale}
                    /* Sekmenin sözlüğünden çeviren `t` — Planlanan'da
                       kolon başlığı "bütçe" demez (plannedLabels.ts). */
                    t={tv}
                    active={active}
                    direction={sort.direction}
                  />
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {sortedTree.years.map((year) => {
            const yearOpen = !closedYears.has(year.key);
            return (
              <React.Fragment key={year.key}>
                {/* Satırda `role="button"` YOK: ARIA'da button rolü
                    "children presentational" taşır ve satırın içindeki
                    sayaç hapı ile şeridi erişilebilirlik ağacından
                    düşürürdü. Açma/kapama gerçek bir düğmede. */}
                <tr
                  onClick={() => toggle(setClosedYears, year.key)}
                  className={cn(
                    // `border-b` → `border-y`: bant artık iki kenarı olan
                    // bir BANT; tek alt çizgiyle yalnızca kalın bir satırdı.
                    "group/year cursor-pointer border-y border-[var(--plane-line-strong)]",
                    "[&>td]:bg-[var(--plane-1)]",
                  )}
                >
                  <td
                    data-col="fiscalPeriod"
                    data-value={year.fiscalPeriod}
                    className={cn("relative pl-4 pr-3 py-2.5 align-middle", stickyCell)}
                  >
                    <span className="flex items-center gap-2">
                      {/* Tablodaki TEK marka pikseli: 2×16 → 3×20. Yeni
                          renk değil, var olan rengin görülebilir
                          kalınlığı. Marka rengi "bu bir grup başlığı" der,
                          kâr/zarar demez — kırmızı-yeşil ekseninde değil. */}
                      <span
                        aria-hidden
                        className="h-5 w-[0.1875rem] shrink-0 rounded-full bg-[var(--brand-via)]"
                      />
                      <button
                        type="button"
                        aria-expanded={yearOpen}
                        onClick={(e) => {
                          e.stopPropagation();
                          toggle(setClosedYears, year.key);
                        }}
                        className="flex min-w-0 items-center gap-2 rounded-sm text-left outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
                      >
                        <ChevronDown
                          className={cn(
                            "size-4 shrink-0 transition-transform duration-150 ease-out",
                            yearOpen ? "rotate-0 text-foreground/[0.55]" : "-rotate-90 text-foreground/[0.45]",
                            "group-hover/year:text-foreground",
                          )}
                        />
                        <span
                          lang={locale}
                          className="truncate text-[0.65625rem] font-bold uppercase tracking-[0.14em] text-foreground/[0.78]"
                        >
                          {t("fc.budget.group.year").replace("{v}", year.fiscalPeriod)}
                        </span>
                      </button>
                      {/* Merkez sayısı cümleden HAPA: göz cümle okumaz,
                          üstveri tarar. */}
                      <span className="inline-flex h-4 min-w-5 items-center justify-center rounded-full bg-[var(--plane-2)] px-1.5 text-[0.59375rem] font-semibold tabular-nums text-foreground/[0.78] ring-1 ring-[var(--plane-line)]">
                        {formatNumber(year.centers.length)}
                      </span>
                    </span>
                  </td>
                  {columns.map((c) =>
                    c.field === "scope" ? (
                      <td
                        key={c.field}
                        className="px-3.5 py-2.5 align-middle text-[0.65625rem] font-medium tracking-[0.03em] text-foreground/[0.45]"
                      >
                        {plural(year.centers.length, "fc.budget.group.centers")}
                      </td>
                    ) : c.field === "description" ? (
                      /* Açıklama YALNIZ ay yaprağında dolu — grup satırı birden çok
                         kaydı topluyor, orada tek bir kaydın notunu göstermek onu
                         bütün gruba aitmiş gibi okuturdu. */
                      <td key={c.field} className="px-3.5" />
                    ) : (
                      <BudgetMoney
                        key={c.field}
                        field={c.field}
                        value={c.field === "periodBudgetUsd" ? year.periodBudgetUsd : year.annualBudgetUsd}
                        className={
                          c.field === "periodBudgetUsd"
                            ? "py-2.5 text-[0.875rem] font-bold tracking-[-0.01em] text-foreground"
                            : "py-2.5 text-[0.78125rem] font-semibold text-foreground/[0.55]"
                        }
                      />
                    ),
                  )}
                </tr>

                {yearOpen &&
                  groupByParent(year.centers, (c) => c.costCenter).map((node) => {
                    if (node.kind === "item") {
                      const center = node.item;
                      return (
                        <CenterRows
                          key={center.key}
                          center={center}
                          open={openCenters.has(center.key)}
                          openCats={openCats}
                          onToggle={() => toggleCenter(center.key)}
                          onToggleCat={(k) => toggle(setOpenCats, k)}
                          label={label}
                          locale={locale}
                          plural={plural}
                          stickyCell={stickyCell}
                          columns={columns}
                          variant={variant}
                        />
                      );
                    }
                    const gKey = `${year.key}::${node.name}`;
                    const gOpen = openGroups.has(gKey);
                    return (
                      <React.Fragment key={gKey}>
                        <BudgetGroupRow
                          name={node.name}
                          centers={node.items}
                          open={gOpen}
                          onToggle={() => toggle(setOpenGroups, gKey)}
                          columns={columns}
                          stickyCell={stickyCell}
                          locale={locale}
                          plural={plural}
                        />
                        {gOpen &&
                          node.items.map((center) => (
                            <CenterRows
                              key={center.key}
                              center={center}
                              inGroup
                              open={openCenters.has(center.key)}
                              openCats={openCats}
                              onToggle={() => toggleCenter(center.key)}
                              onToggleCat={(k) => toggle(setOpenCats, k)}
                              label={label}
                              locale={locale}
                              plural={plural}
                              stickyCell={stickyCell}
                              columns={columns}
                              variant={variant}
                            />
                          ))}
                      </React.Fragment>
                    );
                  })}
              </React.Fragment>
            );
          })}
          {/* DOLGU SATIRI — toplamı panelin DİBİNE iter.
              Yapışkan `tfoot` yalnızca içerik scrollport'tan UZUNKEN dibe
              yapışır; bu iki ağaçta 6–11 merkez var, yani tablo panelden
              kısa kalıyor ve toplam satırı ortada asılı, altında boş bir
              alanla duruyordu (ölçüldü: 161px). `table` `h-full` olunca
              artan yükseklik BU satıra gider — öteki satırların boyu
              değişmez (ölçüldü: 42px önce de sonra da). İçerik taşarsa
              satır sıfır yükseklikte kalır ve hiçbir şey değişmez.
              Gerçekleşen sekmesinde gerek yok: orada satır sayısı zaten
              her zaman taşırıyor. */}
          <tr aria-hidden className="h-full">
            <td colSpan={1 + columns.length} />
          </tr>
        </tbody>
        {/* KELİME KÜÇÜLÜR, RAKAM BÜYÜR: toplam satırı bugüne kadar
            topladığı satırlardan küçük basılıyordu. */}
        <tfoot className="sticky bottom-0 z-10">
          {/* Zemin ve çizgi satırdan TÜM hücrelere iner: `Money`/`Pct`
              kendi `<td>`lerini basıyor ve tek tek boyanamaz. `.x > td`
              özgüllüğü hücrenin kendi sınıfını geçer. */}
          {/* Band KARE köşelidir: panelin alt kenarı da kare
              (`rounded-b-none`), yani band sayfanın dibine düz bir şerit
              olarak oturur — Gerçekleşen sekmesindeki görünümün aynısı. */}
          <tr className="[&>td]:bg-[var(--plane-2)] [&>td]:shadow-[inset_0_1px_0_0_var(--plane-line-strong)]">
            <td
              className={cn(
                "pl-4 pr-3 py-3 align-middle",
                stuck && "sticky left-0 z-20 bg-[var(--plane-2)]",
              )}
            >
              <BudgetTip
                locale={locale}
                label={
                  searchQuery
                    ? t("fc.table.totalFiltered")
                        .replace("{count}", formatNumber(tree.rowCount))
                        .replace("{total}", formatNumber(tree.rowCount))
                    : t("fc.table.total").replace("{count}", formatNumber(tree.rowCount))
                }
                icon={Calculator01Icon}
                lead={t("fc.total.hint")}
                align="start"
                side="top"
                className="text-[0.625rem] font-bold uppercase tracking-[0.14em] text-foreground/[0.55]"
              />
            </td>
            {columns.map((c) =>
              c.field === "scope" ? (
                <td key={c.field} className="px-3.5 py-3" />
              ) : c.field === "description" ? (
                /* Açıklama YALNIZ ay yaprağında dolu — grup satırı birden çok
                   kaydı topluyor, orada tek bir kaydın notunu göstermek onu
                   bütün gruba aitmiş gibi okuturdu. */
                <td key={c.field} className="px-3.5" />
              ) : (
                /* Yıllık toplam TEKİLLEŞTİRİLMİŞtir, Σ değil — açıklaması
                   kolon başlığındaki balonda. */
                <BudgetMoney
                  key={c.field}
                  field={c.field}
                  value={c.field === "periodBudgetUsd" ? tree.periodBudgetUsd : tree.annualBudgetUsd}
                  className={
                    c.field === "periodBudgetUsd"
                      ? "py-3 text-[0.9375rem] font-bold tracking-[-0.012em] text-foreground"
                      : "py-3 text-[0.78125rem] font-semibold text-foreground/[0.55]"
                  }
                />
              ),
            )}
          </tr>
        </tfoot>
      </table>

      {/* Gerçekleşen sekmesindeki sağ tık menüsünün AYNISI; hücreler
          `data-col`/`data-value` taşır, menü değeri DOM'dan okur. */}
      <CellContextMenuHost
        scrollerRef={scrollerRef}
        columns={cellColumns}
        onAsk={setCellAsk}
        onFilterByValue={onFilterByValue}
        filterableFields={BUDGET_FILTERABLE}
      />
      {cellAsk && (
        // ⚠️ `contextPrefix`: "Sabit Giderler" deseydik asistan bir BÜTÇE
        // rakamını gerçekleşen sanırdı.
        <FixedCostCellAsk
          target={cellAsk}
          contextPrefix={t("fc.tab.budget")}
          onClose={() => setCellAsk(null)}
        />
      )}
    </div>
  );
}

/* ─────────── Sıralanabilir başlık parçaları ─────────── */

/** Sıralama imzası — Gerçekleşen tablosunun aynısı: aktifse yön oku,
 *  değilse soluk çift ok ("bu başlık sıralanabilir"). */
function SortGlyph({ active, direction }: { active: boolean; direction: "asc" | "desc" }) {
  if (!active) return <ChevronsUpDown className="size-3 shrink-0 opacity-30" />;
  return direction === "asc" ? (
    <ChevronUp className="size-3 shrink-0" />
  ) : (
    <ChevronDown className="size-3 shrink-0" />
  );
}

/** Balon KOLONA aittir, konumuna değil: kolon sürüklenince açıklaması da
 *  onunla gider. */
function BudgetHeadLabel({
  field,
  singleMonth,
  locale,
  t,
  active,
  direction,
}: {
  field: string;
  singleMonth: boolean;
  locale: string;
  t: (k: string) => string;
  active: boolean;
  direction: "asc" | "desc";
}) {
  const glyph = <SortGlyph active={active} direction={direction} />;
  if (field === "scope") {
    return (
      <span className="inline-flex items-center gap-1">
        <span lang={locale}>{t("fc.budget.col.scope")}</span>
        {glyph}
      </span>
    );
  }
  if (field === "description") {
    /* ⚠️ Bu dal ŞART: alanı tanımayan `BudgetHeadLabel` son dala düşüp
       YILLIK başlığını basıyordu — ekranda iki tane "Annual Projected"
       görünüyordu. */
    return (
      <span className="inline-flex items-center gap-1">
        <span lang={locale}>{t("fc.planned.col.description")}</span>
        {glyph}
      </span>
    );
  }
  if (field === "periodBudgetUsd") {
    return (
      <span className="inline-flex flex-row-reverse items-center gap-1">
        {glyph}
        <BudgetTip
          locale={locale}
          label={singleMonth ? t("fc.budget.col.monthly") : t("fc.budget.col.period")}
          unit={t("fc.unit.usd")}
          icon={TargetDollarIcon}
          lead={t("fc.pnl.col.budgetPeriod.hint")}
          note={t("fc.col.budget.note")}
        />
      </span>
    );
  }
  return (
    <span className="inline-flex flex-row-reverse items-center gap-1">
      {glyph}
      {/* Ham `title` SÖKÜLDÜ: geç açılıyor, biçimsiz ve dokunmatikte hiç
          açılmıyordu — üstelik anlattığı şey sayfanın en pahalı tuzağı. */}
      <BudgetTip
        locale={locale}
        label={t("fc.budget.col.annual")}
        unit={t("fc.unit.usd")}
        icon={Alert02Icon}
        lead={t("fc.col.annual.hint")}
        note={t("fc.col.annual.note")}
      />
    </span>
  );
}

/**
 * ÜST MERKEZ SATIRI (TRADING CO) — mali yıl bandının çocuğu, merkezlerin
 * ebeveyni. Rakamları ÇOCUKLARINDAN toplanır.
 *
 * ⚠️ YILLIK BÜTÇE de toplanır ama bu güvenlidir: her merkezin
 * `annualBudgetUsd`i selector'da ZATEN tekilleştirilmiş (aynı planın 12
 * aylık satırında tekrar eden yıllık tutar bir kez sayılıyor). Farklı
 * merkezler farklı planlar taşıdığı için toplamak doğru — tuzağa düşen
 * şey aynı planın aylarını toplamaktı, o burada olmuyor.
 */
function BudgetGroupRow({
  name,
  centers,
  open,
  onToggle,
  columns,
  stickyCell,
  locale,
  plural,
}: {
  name: string;
  centers: readonly BudgetCenterNode[];
  open: boolean;
  onToggle: () => void;
  columns: readonly GroupedColumn[];
  stickyCell: string;
  locale: string;
  plural: (n: number, key: string) => string;
}) {
  const periodBudgetUsd = centers.reduce((a, c) => a + c.periodBudgetUsd, 0);
  const annualBudgetUsd = centers.reduce((a, c) => a + c.annualBudgetUsd, 0);
  return (
    <tr
      onClick={onToggle}
      className={cn(
        "group/grp cursor-pointer border-t border-[var(--plane-line)]",
        "[&>td]:transition-colors [&>td]:duration-100",
        open ? "[&>td]:bg-[var(--plane-1)]" : "hover:[&>td]:bg-[var(--plane-1)]",
      )}
    >
      <td
        data-col="costCenter"
        data-value={name}
        className={cn(
          "relative pl-4 pr-3 py-3 align-middle",
          "before:absolute before:left-6 before:top-0 before:bottom-0 before:w-px",
          "before:bg-[var(--plane-line-soft)] before:content-['']",
          stickyCell,
        )}
      >
        <span className="relative flex min-w-0 items-center gap-2 pl-6">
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
            {/* Kimlik çipi merkezlerinkiyle AYNI kuralla: monogram adın
                ilk iki kelimesinden ("TRADING CO" → TC), renk adından
                hash'lenen hue. İki sekmede de aynı grup aynı rengi alır. */}
            <CenterChip name={name} />
            <span lang={locale} className="min-w-0 truncate text-[0.875rem] font-bold tracking-[-0.006em] text-foreground">
              {name}
            </span>
          </button>
        </span>
      </td>
      {columns.map((c) =>
        c.field === "scope" ? (
          <td
            key={c.field}
            className="px-3.5 py-3 align-middle text-[0.65625rem] font-medium tracking-[0.03em] text-foreground/[0.45]"
          >
            {plural(centers.length, "fc.budget.group.centers")}
          </td>
        ) : c.field === "description" ? (
          /* Açıklama YALNIZ ay yaprağında dolu — grup satırı birden çok
             kaydı topluyor, orada tek bir kaydın notunu göstermek onu
             bütün gruba aitmiş gibi okuturdu. */
          <td key={c.field} className="px-3.5" />
        ) : (
          <BudgetMoney
            key={c.field}
            field={c.field}
            value={c.field === "annualBudgetUsd" ? annualBudgetUsd : periodBudgetUsd}
            className="py-3 text-[0.875rem] font-semibold text-foreground"
          />
        ),
      )}
    </tr>
  );
}

/** Tutar hücresi — kolon sırası kullanıcınındır, hücre de alan adına göre
 *  üretilir; sabit sırayla yazılmış hücreler sürükleme sonrası başlıkla
 *  veriyi sessizce ayrıştırırdı. */
function BudgetMoney({
  field,
  value,
  className,
}: {
  field: string;
  value: number;
  className?: string;
}) {
  const money = formatCurrencyParts(value);
  return (
    <td
      // Sağ tık menüsü değeri buradan okur; alan adı ERP'deki adla
      // aynı kalır (`monthlyBudgetUsd`), kolon başlığı pencereye göre
      // "Aylık" ya da "Dönem" yazsa da.
      data-col={field === "periodBudgetUsd" ? "monthlyBudgetUsd" : field}
      // ⚠️ BURADA BİRİM KALIR — ekran onu artık basmıyor olsa bile. Bu
      // dize panoya ve asistana gidiyor; ikisinde de yanında bir kolon
      // başlığı YOK, yani birimsiz bir sayıya dönerdi.
      data-value={formatCurrency(value)}
      className={cn("px-3.5 text-right align-middle tabular-nums", className)}
    >
      {/* Para birimi glifi HÜCREDE basılmaz: kolonun tamamı aynı birimde
          ve birim başlıkta bir kez yazıyor (P&L tablosuyla aynı karar).
          `pre`/`post` bilinçli olarak çizilmiyor. */}
      {money.sign}
      {money.body}
    </td>
  );
}

/* ─────────── Infotip tetikleyicisi ─────────── */

/**
 * Kolon başlığındaki açıklama balonu — P&L tablosundaki `ThTip`'in ikizi.
 *
 * Ham `title=""` özniteliğinin yerine geçer: o geç açılır, biçimsizdir ve
 * DOKUNMATİKTE HİÇ AÇILMAZ — üstelik anlattığı şey bu sayfanın en pahalı
 * tuzağı (yıllık tutarın toplanamaması). Glif KALICIDIR: hover'a bağlı
 * bilgi ikinci kez hover'a bağlı olamaz.
 */
function BudgetTip({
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
  /** Kolonun para birimi — başlıkta bir kez, hücrelerde hiç. */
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
          // Sağa yaslı kolonda glif SOLA düşer, rakam kenarını bozmasın.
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

/* ─────────── Merkez + kategori + ay satırları ─────────── */

function CenterRows({
  center,
  inGroup = false,
  open,
  openCats,
  onToggle,
  onToggleCat,
  label,
  locale,
  plural,
  stickyCell,
  columns,
  variant,
}: {
  center: BudgetCenterNode;
  /** Bir ÜST MERKEZİN çocuğu mu — öyleyse 24px içeride ve rayla. */
  inGroup?: boolean;
  open: boolean;
  openCats: Set<string>;
  onToggle: () => void;
  onToggleCat: (key: string) => void;
  label: (text: string) => React.ReactNode;
  locale: string;
  plural: (n: number, key: string) => string;
  stickyCell: string;
  columns: readonly GroupedColumn[];
  variant: FcLabelVariant;
}) {
  return (
    <>
      <tr
        onClick={onToggle}
        className={cn(
          "group/center cursor-pointer border-t border-[var(--plane-line)]",
          "[&>td]:transition-colors [&>td]:duration-100",
          open ? "[&>td]:bg-[var(--plane-1)]" : "hover:[&>td]:bg-[var(--plane-1)]",
        )}
      >
        <td
          data-col="costCenter"
          data-value={center.costCenter}
          className={cn(
            "relative pl-4 pr-3 py-3 align-middle",
            inGroup && "pl-10",
            // RAY: yılın chevron merkezi = pl-4(16) + 8 = 24px.
            "before:absolute before:left-6 before:top-0 before:bottom-0 before:w-px",
            "before:bg-[var(--plane-line-soft)] before:content-['']",
            stickyCell,
          )}
        >
          <span className="relative flex min-w-0 items-center gap-2 pl-6">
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
                  open ? "rotate-0 text-foreground/[0.55]" : "-rotate-90 text-foreground/[0.45]",
                  "group-hover/center:text-foreground",
                )}
              />
              {/* Çip HAM kanonik adı alır, vurgulanmış etiketi değil:
                  rengi ve monogramı aramadan bağımsız sabit kalmalı. */}
              <CenterChip name={center.costCenter} />
              <span className="min-w-0">
                <span className="block truncate text-[0.84375rem] font-semibold tracking-[-0.006em] text-foreground">
                  {label(center.costCenter)}
                </span>
                <span className="mt-px block truncate text-[0.65625rem] font-medium tracking-[0.04em] text-foreground/[0.45]">
                  {center.companies.join(" · ")}
                </span>
              </span>
            </button>
          </span>
        </td>
        {columns.map((c) =>
          c.field === "scope" ? (
            /* Cümleden İKİ HAPA: "4 kategori · 12 ay" bir cümledir ve göz
               cümle okumaz. Satır başına 2 span, sıfır efekt. */
            <td key={c.field} className="px-3.5 py-2.5 align-middle">
              <span className="flex items-center gap-1.5">
                <span className="inline-flex h-4 items-center rounded-full bg-[var(--plane-2)] px-1.5 text-[0.59375rem] font-semibold tabular-nums text-foreground/[0.55] ring-1 ring-[var(--plane-line)]">
                  {plural(center.categories.length, "fc.budget.group.cats")}
                </span>
                <span className="inline-flex h-4 items-center rounded-full bg-[var(--plane-2)] px-1.5 text-[0.59375rem] font-semibold tabular-nums text-foreground/[0.55] ring-1 ring-[var(--plane-line)]">
                  {plural(center.monthCount, "fc.budget.group.months")}
                </span>
              </span>
            </td>
          ) : c.field === "description" ? (
            /* Açıklama YALNIZ ay yaprağında dolu — grup satırı birden çok
               kaydı topluyor, orada tek bir kaydın notunu göstermek onu
               bütün gruba aitmiş gibi okuturdu. */
            <td key={c.field} className="px-3.5" />
          ) : (
            /* Dönem bütçesi bu tablonun MANŞETİ; yıllık bağlamdır ve
               tuzaklı kolon olduğu için en hafif mürekkebi alır. */
            <BudgetMoney
              key={c.field}
              field={c.field}
              value={c.field === "periodBudgetUsd" ? center.periodBudgetUsd : center.annualBudgetUsd}
              className={
                c.field === "periodBudgetUsd"
                  ? "py-2.5 text-[0.875rem] font-semibold tracking-[-0.01em] text-foreground"
                  : "py-2.5 text-[0.78125rem] text-foreground/[0.55]"
              }
            />
          ),
        )}
      </tr>

      {open &&
        center.categories.map((cat) => (
          <CategoryRows
            key={cat.key}
            cat={cat}
            open={openCats.has(cat.key)}
            onToggle={() => onToggleCat(cat.key)}
            label={label}
            locale={locale}
            plural={plural}
            stickyCell={stickyCell}
            columns={columns}
            variant={variant}
          />
        ))}
    </>
  );
}

function CategoryRows({
  cat,
  open,
  onToggle,
  label,
  locale,
  plural,
  stickyCell,
  columns,
  variant,
}: {
  cat: BudgetCategoryNode;
  open: boolean;
  onToggle: () => void;
  label: (text: string) => React.ReactNode;
  locale: string;
  plural: (n: number, key: string) => string;
  stickyCell: string;
  columns: readonly GroupedColumn[];
  variant: FcLabelVariant;
}) {
  /* Bütçede tek aylık bir kategoride açılacak bir şey yok: ay satırı
     kategorinin birebir aynısı olurdu.
     ⚠️ PLANLANANDA öyle DEĞİL: orada yaprak "ay" değil KAYIT — aynı
     merkez/kategori/ayda birden fazla plan satırı olabiliyor ve her biri
     kendi AÇIKLAMASINI taşıyor. Tek kayıtlı bir kategoriyi kapalı
     bırakmak, ekranda görünen tek açıklamayı erişilemez kılardı. */
  const expandable = variant === "planned" ? cat.months.length > 0 : cat.months.length > 1;
  return (
    <>
      <tr
        onClick={expandable ? onToggle : undefined}
        className={cn(
          // Kategori çizgisi KALIR: dört kademeli bir ağaçta hem kategori
          // hem ay çizgisi kalkarsa yapıyı taşıyan tek şey dikey ray olur.
          // Yalnız AY satırının çizgisi kalkar — kademe farkı böylece
          // "çizgili ↔ çizgisiz" olur, 1 puanlık alfadan ölçülemeyecek
          // kadar güçlü bir sinyal.
          "border-b border-[var(--plane-line-soft)]",
          expandable &&
            "cursor-pointer [&>td]:transition-colors [&>td]:duration-100 hover:[&>td]:bg-[var(--plane-1)]",
        )}
      >
        <td
          data-col="category"
          // Menü ekrandaki adı taşır (arama samanlığı da etikete göre).
          data-value={categoryLabel(cat.category)}
          // Ham ERP yazımı balonda.
          title={categoryOriginal(cat.category)}
          className={cn(
            "relative pl-4 pr-3 py-1 align-middle",
            "before:absolute before:left-12 before:top-0 before:bottom-0 before:w-px",
            "before:bg-[var(--plane-line-soft)] before:content-['']",
            stickyCell,
          )}
        >
          <span className="relative flex min-w-0 items-center gap-2 pl-12">
            {expandable ? (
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
                    "size-4 shrink-0 text-foreground/[0.45] transition-transform duration-150 ease-out",
                    open ? "rotate-0" : "-rotate-90",
                  )}
                />
                <span className="truncate text-[0.75rem] font-medium text-foreground/[0.78]">
                  {label(categoryLabel(cat.category))}
                </span>
              </button>
            ) : (
              <>
                {/* Dolgu ray modülüyle EŞLEŞMEK ZORUNDA: `size-3` iken
                    tek aylık kategoriler chevron'lulardan 4px kayıyordu. */}
                <span aria-hidden className="size-4 shrink-0" />
                <span className="truncate text-[0.75rem] font-medium text-foreground/[0.78]">
                  {label(categoryLabel(cat.category))}
                </span>
              </>
            )}
          </span>
        </td>
        {columns.map((c) =>
          c.field === "scope" ? (
            /* Bu hücre ya bir AY ya da "12 ay" sayacıdır; yalnız ay
               olduğunda menüye açılır — "12 ay"a göre süzmek diye bir şey
               yok. */
            <td
              key={c.field}
              data-col={cat.months.length > 1 ? undefined : "monthLabel"}
              data-value={
                cat.months.length > 1 ? undefined : monthLabel(cat.months[0]?.monthKey ?? "", locale)
              }
              className="px-3.5 py-1 align-middle text-[0.65625rem] text-foreground/[0.45]"
            >
              {cat.months.length > 1
                ? plural(cat.months.length, "fc.budget.group.months")
                : monthLabel(cat.months[0]?.monthKey ?? "", locale)}
            </td>
          ) : c.field === "description" ? (
            /* Açıklama YALNIZ ay yaprağında dolu — grup satırı birden çok
               kaydı topluyor, orada tek bir kaydın notunu göstermek onu
               bütün gruba aitmiş gibi okuturdu. */
            <td key={c.field} className="px-3.5" />
          ) : (
            <BudgetMoney
              key={c.field}
              field={c.field}
              value={c.field === "periodBudgetUsd" ? cat.periodBudgetUsd : cat.annualBudgetUsd}
              className={
                c.field === "periodBudgetUsd"
                  ? "py-1 text-[0.78125rem] text-foreground/[0.78]"
                  : "py-1 text-[0.78125rem] text-foreground/[0.45]"
              }
            />
          ),
        )}
      </tr>

      {expandable &&
        open &&
        cat.months.map((m) => (
          // Ay satırında yatay çizgi YOK: dikey ray taşıyor.
          <tr key={m.key}>
            <td
              data-col="monthLabel"
              data-value={m.dateIso ? formatDate(m.dateIso) : monthLabel(m.monthKey, locale)}
              className={cn(
                "relative pl-4 pr-3 py-1 align-middle",
                "before:absolute before:left-[4.5rem] before:top-0 before:bottom-0 before:w-px",
                "before:bg-[var(--plane-line-soft)] before:content-['']",
                stickyCell,
              )}
            >
              <span className="relative flex min-w-0 items-center gap-2 pl-[4.5rem]">
                <span aria-hidden className="size-4 shrink-0" />
                <span className="truncate text-[0.71875rem] tabular-nums text-foreground/[0.55]">
                  {/* Planlananda TAM TARİH: yaprak kayıt düzeyinde ve aynı
                      ayda birden fazla plan olabiliyor — "Ağu 26" hangisinin
                      hangisi olduğunu söylemiyordu. Bütçede gün yok, orada
                      ay etiketi kalır. */}
                  {m.dateIso ? formatDate(m.dateIso) : monthLabel(m.monthKey, locale)}
                </span>
              </span>
            </td>
            {columns.map((c) =>
              c.field === "periodBudgetUsd" ? (
                <BudgetMoney
                  key={c.field}
                  field={c.field}
                  value={m.monthlyBudgetUsd}
                  className="py-1 text-[0.71875rem] text-foreground/[0.55]"
                />
              ) : c.field === "annualBudgetUsd" ? (
                /* Ay satırında YILLIK tutar bilerek boş: tek ayın yanında
                   duran yıllık rakam, alan adı tuzağının davet ettiği
                   yanlış okumanın ta kendisi. Açıklaması kolon başlığının
                   balonunda. */
                <td key={c.field} className="px-3.5 py-1 text-right align-middle text-pl-neutral/70">
                  —
                </td>
              ) : c.field === "description" ? (
                <td
                  key={c.field}
                  data-col="description"
                  data-value={m.description ?? ""}
                  title={m.description || undefined}
                  className="max-w-0 px-3.5 py-1 align-middle text-[0.71875rem] text-foreground/[0.55]"
                >
                  <span className="block truncate">{m.description || ""}</span>
                </td>
              ) : (
                <td key={c.field} className="px-3.5 py-1" />
              ),
            )}
          </tr>
        ))}
    </>
  );
}

/* ─────────── Mobil ─────────── */

function BudgetGroupCards({
  tree,
  closedYears,
  openCenters,
  onToggleYear,
  onToggleCenter,
  label,
  plural,
  variant = "budget",
}: {
  tree: BudgetTree;
  closedYears: Set<string>;
  openCenters: Set<string>;
  onToggleYear: (key: string) => void;
  onToggleCenter: (key: string) => void;
  label: (text: string) => React.ReactNode;
  plural: (n: number, key: string) => string;
  /** Etiket sözlüğü — Planlanan'da "bütçe" değil "planlanan". */
  variant?: FcLabelVariant;
}) {
  const { t, locale } = useLocale();
  const tv = React.useCallback(
    (key: string) => t(variantKey(variant, key)),
    [t, variant],
  );
  return (
    <div className="flex min-h-0 w-full min-w-0 flex-1 flex-col">
      {/* Radix balonu dokunmatikte güvenilir açılmaz: yıllık tutarın
          toplanmadığı gerçeği tooltip'siz kalamaz. */}
      <p className="shrink-0 border-b border-[var(--plane-line-soft)] px-3 py-1.5 text-[0.65625rem] leading-snug text-foreground/[0.55]">
        {tv("fc.budget.mobileNote")}
      </p>
      {/* Telefonda İÇ kaydırma YOK: sayfa kayar. */}
      <div className="min-h-0 min-w-0 flex-1 overflow-auto px-3 py-2 max-md:flex-none max-md:overflow-visible">
        {tree.years.map((year) => {
          const yearOpen = !closedYears.has(year.key);
          return (
            <section key={year.key} className="mb-3 min-w-0">
              <button
                type="button"
                onClick={() => onToggleYear(year.key)}
                aria-expanded={yearOpen}
                className="mb-1.5 flex min-h-11 w-full items-center gap-2 px-1 text-left"
              >
                <span
                  aria-hidden
                  className="h-4 w-[0.1875rem] shrink-0 rounded-full bg-[var(--brand-via)]"
                />
                <ChevronDown
                  className={cn(
                    "size-3.5 shrink-0 text-muted-foreground transition-transform",
                    yearOpen ? "rotate-0" : "-rotate-90",
                  )}
                />
                <span
                  lang={locale}
                  className="text-[0.65625rem] font-bold uppercase tracking-[0.14em] text-foreground/[0.78]"
                >
                  {t("fc.budget.group.year").replace("{v}", year.fiscalPeriod)}
                </span>
                <span className="ml-auto text-[0.875rem] font-bold tabular-nums text-foreground">
                  {formatCurrency(year.periodBudgetUsd)}
                </span>
              </button>

              {yearOpen && (
                <ul className="flex min-w-0 flex-col gap-2">
                  {year.centers.map((center) => {
                    const open = openCenters.has(center.key);
                    return (
                      <li
                        key={center.key}
                        className={cn(
                          "min-w-0 overflow-hidden rounded-2xl ring-1 ring-[var(--plane-line)]",
                          open ? "bg-[var(--plane-1)]" : "bg-[var(--plane-0)]",
                        )}
                      >
                        <button
                          type="button"
                          onClick={() => onToggleCenter(center.key)}
                          aria-expanded={open}
                          className="flex w-full items-start gap-2 px-3 py-2.5 text-left"
                        >
                          <ChevronDown
                            className={cn(
                              "mt-0.5 size-3.5 shrink-0 text-muted-foreground transition-transform",
                              open ? "rotate-0" : "-rotate-90",
                            )}
                          />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[0.84375rem] font-semibold tracking-[-0.006em]">
                              {label(center.costCenter)}
                            </span>
                            <span className="mt-1 flex items-center justify-between gap-2 text-[0.6875rem] text-muted-foreground">
                              <span className="truncate">
                                {`${plural(
                                  center.categories.length,
                                  "fc.budget.group.cats",
                                )} · ${plural(center.monthCount, "fc.budget.group.months")}`}
                              </span>
                              <span className="shrink-0 text-[0.84375rem] font-semibold tabular-nums text-foreground">
                                {formatCurrency(center.periodBudgetUsd)}
                              </span>
                            </span>
                          </span>
                        </button>
                        {open && (
                          <ul className="min-w-0 border-t border-[var(--plane-line-soft)] px-3 py-2">
                            {center.categories.map((cat) => (
                              <li key={cat.key} className="min-w-0 py-0.5">
                                <div className="flex items-baseline justify-between gap-2 text-[0.71875rem]">
                                  <span className="min-w-0 truncate text-muted-foreground">
                                    {label(categoryLabel(cat.category))}
                                  </span>
                                  <span className="shrink-0 tabular-nums">
                                    {formatCurrency(cat.periodBudgetUsd)}
                                  </span>
                                </div>
                                {cat.months.length > 1 && (
                                  <div className="truncate text-[0.65625rem] text-muted-foreground/70">
                                    {cat.months
                                      .map((m) => monthLabel(m.monthKey, locale))
                                      .join(" · ")}
                                  </div>
                                )}
                              </li>
                            ))}
                          </ul>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          );
        })}
      </div>
      <MobileTotalBar label={t("fc.pnl.total")} value={formatCurrency(tree.periodBudgetUsd)} />
    </div>
  );
}
