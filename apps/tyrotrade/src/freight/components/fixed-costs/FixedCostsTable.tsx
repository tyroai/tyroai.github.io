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

/** Kapsam dışı kolonlara geçilen sabit boş dizi — her render'da yeni bir
 *  `[]` üretmek gereksiz iş yaratır. */
const EMPTY_HIGHLIGHT: string[] = [];

/** Sabit satır yüksekliği (px) — py-2.5 + 13px metin, ölçüldü. Pencereleme
 *  aritmetiği buna dayanır. */
const ROW_HEIGHT = 40;
/** Pencerenin üstünde ve altında fazladan basılan satır sayısı: hızlı
 *  kaydırmada boş bant görünmesin diye. */
const OVERSCAN = 8;

export interface FixedCostSort {
  field: FixedCostField;
  direction: "asc" | "desc";
}

/**
 * Fiş hareketleri tablosu.
 *
 * Veri Yönetimi'ndeki `EntityRowsTable` ile aynı görsel dil (yapışkan başlık,
 * accent'li sıralama, `tabular-nums`) ama ham Dataverse satırları yerine
 * şekillendirilmiş rapor satırlarını basar. İki ek yetenek:
 *
 *  • Başlıklar sürüklenerek yeniden sıralanır (sıra `columns.ts`'te saklanır).
 *  • Her hücrenin üstüne gelince asistana soru sorma ikonu çıkar.
 */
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
  /** Süzgeçsiz dönem toplamı — arama açıkken tfoot "{count} / {total}" der. */
  totalRowCount?: number;
  columns: FixedCostColumn[];
  onReorder: (fields: FixedCostField[]) => void;
  sort: FixedCostSort;
  onSortChange: (next: FixedCostSort) => void;
  /** Katlanmış arama kelimeleri — eşleşen hücre parçaları işaretlenir. */
  highlight?: string[];
  /**
   * Arama tek bir kolonla sınırlıysa o alan. Verildiğinde vurgu YALNIZCA
   * o kolonda yanar — kapsam daraltıldığında başka kolonlardaki tesadüfi
   * eşleşmeleri boyamak, kapsamın anlamını görsel olarak yalanlardı.
   */
  highlightField?: FixedCostField | null;
  /** Ham (görünen) sorgu — yalnızca eşleşmesiz boş durum metninde yankılanır. */
  searchQuery?: string;
  onClearSearch?: () => void;
  /**
   * Sağ tık → "Bu değere göre filtrele". Üstteki arama kutusunu o kolona
   * kilitleyip değeri sorgu olarak yazar; yani filtre GÖRÜNÜR bir yerde
   * durur ve tek tıkla geri alınır — tabloya gizli bir süzgeç eklemez.
   */
  onFilterByValue?: (field: FixedCostField, value: string) => void;
  /** Dönem gerçekten boşken "Geçen ay" kısayolu. */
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

  // Kartın açılmış hâlinde gösterilecek alanlar. Kolon sırası KULLANICININ
  // (masaüstünde sürükleyerek belirlediği düzen) — mobilde ayrı bir sıra
  // uydurmak, iki cihazda iki farklı tablo demek olurdu.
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
  // Sürükleme bittikten sonra tarayıcı başlığa bir click daha gönderebiliyor;
  // o click sıralamayı değiştirmesin diye tek seferlik bastırma. Bayrak her
  // yeni pointer temasında sıfırlanır — aksi halde sürüklemeden sonraki İLK
  // gerçek tıklama da yutulurdu.
  const suppressClickRef = React.useRef(false);
  const scrollerRef = React.useRef<HTMLDivElement>(null);
  const [view, setView] = React.useState({ start: 0, end: OVERSCAN * 2 + 30 });

  /**
   * Satır penceresi.
   *
   * "Bu yıl" 3.000 satır getiriyor ve hepsini basmak ölçülen bir kilitlenme
   * demekti: ilk render ana iş parçacığını 3,4 sn, her arama tuşu ~1 sn
   * blokluyordu. Ekranda zaten en fazla ~16 satır var; DOM'da da o kadarı
   * (artı taşma payı) duruyor. Satır yüksekliği SABİT (ROW_HEIGHT) — hücreler
   * `whitespace-nowrap` + `truncate` olduğu için hiçbir satır sarmalanıp
   * uzayamaz, dolayısıyla konum aritmetiği güvenli.
   */
  const recomputeView = React.useCallback(() => {
    const sc = scrollerRef.current;
    if (!sc) return;
    const first = Math.floor(sc.scrollTop / ROW_HEIGHT);
    const visible = Math.ceil(sc.clientHeight / ROW_HEIGHT);
    const start = Math.max(0, first - OVERSCAN);
    const end = Math.min(rows.length, first + visible + OVERSCAN);
    // Aynı pencereye yeniden set etmek her kaydırma karesinde bir render
    // demekti; yalnızca gerçekten değişince güncellenir.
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

  // Süzgeç ya da sıralama değişince liste başa sarılır; eski pencere yeni
  // listede anlamsız olurdu.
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

  // Profilim → Asistan ve uygulamalar sekmesindeki sıralamanın aynı deseni
  // (`profile/CatalogCard.jsx`, `SelectionSection`):
  // HTML5 sürükleme, Firefox için dataTransfer'a veri koyma, hedef kolonda
  // görsel işaret. Dokunmatikte HTML5 sürükleme çalışmaz — klavye/dokunmatik
  // için başlıklar odaklanabilir ve Alt+ok ile taşınır.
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
      // pointerdown, dragstart'tan ÖNCE gelir: normal tıklamada bayrak
      // temizlenir, sürüklemede dragend onu tekrar kaldırır.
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
      // Sayısal kolonlar önce büyükten küçüğe daha faydalı; metin kolonları
      // alfabetik başlasın.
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
    // İki ayrı hiçlik: arama hiçbir şey bulamadı (veri var, sorgu dar) ve
    // dönem gerçekten boş. İkisini aynı cümleyle geçiştirmek, kullanıcıya
    // verinin mi yoksa sorgunun mu suçlu olduğunu söylemez.
    // Dönem GERÇEKTEN boşsa suç sorguda değildir: totalRowCount 0 iken
    // "eşleşme yok" demek, kullanıcıyı aramayı temizlemeye gönderir ve
    // temizleyince de tablo yine boştur. O durumda aşağıdaki dönem-boş
    // dalı (Geçen ay kısayoluyla) kazanır.
    if (searchQuery && (totalRowCount == null || totalRowCount > 0)) {
      return (
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 px-4 py-12 text-center">
          <span className="grid size-10 place-items-center rounded-full bg-foreground/[0.04] text-muted-foreground">
            <HugeiconsIcon icon={Search01Icon} size={20} strokeWidth={2} />
          </span>
          <p className="text-sm text-muted-foreground">
            {/* Fonksiyon değiştirici: kullanıcı "$&" ya da "$$" yazarsa
                String.replace'in özel kalıpları sorguyu bozar; fonksiyonun
                dönüşü ise harfiyen basılır. */}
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
    // Telefonda ızgara YOK. 13 kolon ~2.100px eder ve tek çare yatay
    // kaydırmadır; pratikte kimse sağa kaydırmıyor çünkü orada ne olduğunu
    // görmüyor. Satır bir KARTA dönüşüyor: fiş no, kategori · maliyet
    // merkezi ve tutar görünür, dokununca kalan dokuz alan açılır.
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
        // ⚠️ Telefonda TOPLAM eksikti: veri elde (`total` memo'su bu erken
        // dönüşün ÜSTÜNDE hesaplanıyor) ama yalnızca masaüstü `tfoot`unda
        // basılıyordu — kullanıcı dönemin tutarını hiçbir yerde göremiyordu,
        // altta yalnızca sayfalama vardı. Etiket masaüstü tfoot'unun TA
        // KENDİSİ: telefon ve masaüstü aynı cümleyi, aynı sayacı konuşur.
        total={{
          label:
            searchQuery && totalRowCount != null
              ? t("fc.table.totalFiltered")
                  .replace("{count}", formatNumber(rows.length))
                  .replace("{total}", formatNumber(totalRowCount))
              : t("fc.table.total").replace("{count}", formatNumber(rows.length)),
          // `formatUsd` (2 basamak) KALIR: `formatCurrency`ye (0 basamak)
          // inmek aynı sekmenin aynı rakamını iki cihazda ayrıştırırdı.
          value: formatUsd(total),
        }}
        emptyLabel={emptyText ?? ""}
      />
      {/* Masaüstünde sağ tık; dokunmatikte sağ tık YOK, o yüzden aynı üç
          işlem açılmış kartın her alan satırındaki "…" düğmesinden gelir. */}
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
            // Dokunmatikte sağ tık yok; aynı dördüncü eylem buradan gelir.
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
        // `min-w-0 max-w-full`: içteki `min-w-max` olmadan tablo, GlassPanel'in
        // flex zincirinden yukarı sızıp sayfayı viewport'tan geniş yapar.
        // `flex-1 min-h-0`: yükseklik artık tahmin edilen bir vh tavanı
        // değil, panelin kalan alanı. Sayfanın altında boşluk kalmıyor.
        // `pb-px` KALDIRILDI: yapışkan `tfoot` scrollport'un ALT KENARINA
        // yapışıyor ve o 1 pikselik dolgu, toplam satırı ile panelin
        // kenarı arasında görünür bir şerit bırakıyordu (ölçüldü: panel
        // dibi ile tfoot dibi arasındaki fark tam 1,0px). Son satırın alt
        // çizgisi için de gerekmiyor — o çizgiyi tfoot'un inset gölgesi
        // taşıyor.
        className="relative min-h-0 min-w-0 max-w-full flex-1 overflow-auto bg-[var(--plane-0)]"
      >
        <table
          className="border-collapse table-fixed text-[0.8125rem] tabular-nums"
          style={{ width: tableWidth }}
        >
          {/* Sabit yerleşim + colgroup: sanallaştırma yüzünden DOM'da her an
              yalnızca bir avuç satır var; otomatik yerleşimde kolon
              genişlikleri o satırlara göre hesaplanır ve kaydırdıkça zıplardı. */}
          <colgroup>
            <col style={{ width: ROW_NUMBER_WIDTH }} />
            {columns.map((c) => (
              <col key={c.field} style={{ width: c.width }} />
            ))}
          </colgroup>
          {/* Yapışkan başlığın alt çizgisi border ile ÇİZİLEMEZ: sınır,
              içerik kayarken başlıkla birlikte kaymaz gibi görünür (aslında
              border hücrenindir ve ilk satır altından akar). Gölge sürümü
              yüzeyin kendisinde durur. */}
          {/* Zemin ve ayırıcı çizgi HÜCREDE, satır grubunda DEĞİL: hücre
              opak zemin aldığı an `<thead>`e verilen inset gölge onun
              altında kalıp görünmez olur. Aynı kural gruplu tablolarda. */}
          <thead className="sticky top-0 z-10 [&>tr>th]:bg-[var(--plane-0)]">
            <tr>
              {/* Sıra kolonu yatayda da yapışkan. Zemini OPAK olmalı:
                  `bg-inherit` satırdan devralır, satırın zemini yoktur ve yatay
                  kaydırmada altından geçen hücre metni rakamların üstüne biner. */}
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
                      // Cümle düzeni + normal ağırlık: BÜYÜK HARF başlıklar
                      // 13 kolonda bağırıyordu. Aktif sıralama mürekkep + 2px
                      // alt çizgiyle söylenir (bölgenin tek vurgusu) — eski
                      // accent zemin + accent metin söküldü.
                      // Başlık dili üç sekmede de aynı ve artık
                      // UYGULAMANIN dili: 12px/medium/normal kip.
                      // Mikro-kapiteller (10px bold uppercase 0,13em)
                      // tabloları uygulamanın geri kalanından
                      // ayırıyordu (2026-08-31, istek üzerine).
                      // Bu tablonun başlıkları SIRALANABİLİR ve
                      // SÜRÜKLENEBİLİR, o yüzden chevron ve aktif alt
                      // çizgi burada meşrudur (gruplu tablolarda yok).
                      "px-3.5 py-2.5 text-[0.75rem] font-semibold tracking-[0.01em] text-brand",
                      "shadow-[inset_0_-1px_0_0_color-mix(in_oklab,var(--brand-via)_40%,transparent)]",
                      "whitespace-nowrap select-none",
                      "cursor-pointer hover:bg-[color-mix(in_oklab,var(--foreground)_4%,var(--plane-0))]",
                      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand/40",
                      c.align === "right" ? "text-right" : "text-left",
                      active ? "text-foreground" : "text-foreground/[0.55]",
                      dragIndex === index && "opacity-40",
                      active && !isDropTarget && "shadow-[inset_0_-2px_0_0_var(--brand-via)]",
                      // Bırakma hedefi: taşınan kolonun geleceği kenara çizgi.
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
            {/* Pencerenin üstündeki ve altındaki satırların yerini tutan iki
                boş satır: kaydırma çubuğu tüm listenin boyunda kalır. */}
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
                // Sağ tık menüsü fişin kimliğini SATIRDAN okur: hangi
                // hücreye tıklanırsa tıklansın "Fatura görseli" doğru fişi
                // ister. Şirket de şart — D365'te fiş numarası şirket
                // bazında üretilir.
                data-fc-voucher={row.voucher}
                data-fc-company={row.companyName}
                className="group border-b border-[var(--plane-line-soft)] [&>td]:transition-colors [&>td]:duration-100 hover:[&>td]:bg-[var(--plane-1)]"
              >
                {/* Opak zemin + `group-hover`: satır vurgusu `tr`'nin yarı
                    saydam rengiyle gelir, yapışkan hücre onu göremez, o yüzden
                    vurguyu kendisi taşır. */}
                <td className="sticky left-0 z-[1] bg-[var(--plane-0)] pl-4 pr-3 py-2.5 tabular-nums text-foreground/[0.45] transition-colors group-hover:bg-[var(--plane-1)]">
                  {i + 1}
                </td>
                {columns.map((c) => {
                  const text = cellText(row, c.field);
                  return (
                    <td
                      key={c.field}
                      // ⚠️ `data-value` ŞART: sağ tık menüsü değeri ÖNCE
                      // `data-value`dan, yoksa `title`dan okuyor. Etiketli
                      // kolonlarda `title` artık HAM adı taşıyor, yani
                      // `data-value` olmadan menü ham değeri kopyalar,
                      // asistana ham adı sorar ve "bu değere göre filtrele"
                      // ETİKETLİ samanlıkta ham adı arayıp SIFIR satır
                      // döndürürdü. Ekranda ne yazıyorsa o.
                      data-value={text}
                      // Balon EKRANDAKİNİ değil HAM ERP yazımını gösterir:
                      // görünen ad zaten hücrede duruyor, balonun ekleyeceği
                      // tek şey arkasındaki asıl değer.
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
                    // Toplam satırı ekrandaki EN BÜYÜK rakamı basar:
                    // topladığı satırlardan küçük olması ölçülen bir
                    // hiyerarşi tersinmesiydi.
                    "px-3.5 py-3 align-middle whitespace-nowrap",
                    c.field === "amountUsd"
                      ? "text-[0.9375rem] font-bold tracking-[-0.012em]"
                      : "text-[0.625rem] font-bold uppercase tracking-[0.14em] text-foreground/[0.55]",
                    c.align === "right" && "text-right",
                    // Genel toplam mürekkep rengindedir — vurgu bütçesi
                    // başlıktaki sıralama çizgisinde.
                    c.field === "amountUsd" && "text-foreground"
                  )}
                >
                  {/* Toplam etiketi ilk kolonda durur, hangi kolon oraya
                      taşınmış olursa olsun; tutar ise alana bağlı. İkisi
                      ÇAKIŞABİLİR: tutar kolonu ilk sıraya sürüklenirse tek
                      hücre hem etiketi hem genel toplamı taşır — yoksa
                      toplam tablodan tümden kaybolurdu (review yakaladı).
                      Arama açıkken dilim/dönem oranı yazılır — toplamın
                      neyin toplamı olduğu sorusu açık kalmasın. */}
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
          // Her satır bir fiş satırı: "Fatura görseli" her zaman çıkar.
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


/**
 * Hücre sağ tık menüsü — "TYRO'ya sor" ve "Değeri kopyala".
 *
 * Hücrenin üstüne gelince çıkan soru ikonu 2026-08-14'te KALDIRILDI (istek
 * üzerine): sağ tık aynı iki eylemi veriyor ve tablo, üstünde gezinen
 * fareyi takip eden bir düğme olmadan sakin duruyor. İkonun tarihçesi
 * kalsın diye: bir zamanlar her hücrenin İÇİNDE bir düğme vardı; aylık
 * dönemde 2.054, "bu yıl" seçilince 39.000 düğme ve tablonun 201.000 DOM
 * düğümünün %93'ü (ölçüldü) — kaydırma karesi 33→67 ms, tek bir arama
 * tuşu 6 saniye. Sonra tek bir gezici düğmeye indirildi, şimdi de hiç yok.
 *
 * Bu bileşen tabloDAN AYRI durmaya devam ediyor: menü durumu burada
 * yaşadığı için sağ tık, 3.000 satırlık tabloyu değil yalnızca bunu
 * yeniden render eder.
 *
 * Değerler DOM'dan okunur: her hücre zaten `title` (görünen metin) ve
 * `data-col` (alan adı) taşıyor, yani satır dizinini yukarı taşımaya gerek
 * yok.
 */
/** Uzun basış eşiği. 450 ms: iOS'un kendi callout'undan (≈500 ms) az,
 *  yanlışlıkla tetiklenmeyecek kadar çok. */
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
  // Alan adı yalnızca etiketi bulmak ve `onFilterByValue`'ya geçmek için
  // kullanılıyor; bütçe tablosu da aynı menüyü kendi kolonlarıyla kurar.
  columns: readonly { field: string; labelKey: string }[];
  onAsk: (target: CellAskTarget) => void;
  onFilterByValue?: (field: string, value: string) => void;
  /**
   * Verilirse "Bu değere göre filtrele" YALNIZCA bu alanlarda çıkar.
   * Gerçekleşen tablosu geçmez (her kolonu kapsam olabilir); gruplu iki
   * sekmede ise hücrelerin çoğu bir TOPLAMdır — hiçbir satırda birebir
   * karşılığı olmayan bir tutara göre süzmek boş liste döndürürdü. Bir de
   * P&L'de arama fiş/hareket metnine BİLEREK bakmaz (eşleşmeyen hareket
   * gerçekleşen toplamdan düşer, fark sessizce yanlış çıkar).
   */
  filterableFields?: ReadonlySet<string>;
  /**
   * Sekmeye özel EK eylemler — üç ortak eylemin ARDINA eklenir.
   * (P&L: "Gerçekleşen'de aç".) Menünün gövdesi ortak kalsın diye
   * çağıranın kendi öğesini yazması yerine bir üretici alınıyor: menü
   * durumu burada yaşıyor ve dışarı sızdırılmıyor.
   */
  extraItems?: (ctx: {
    field: string;
    value: string;
    costCenter?: string;
    voucher?: string;
    company?: string;
  }) => ContextMenuItem[];
}) {
  const { t } = useLocale();
  // Sağ tık menüsü. Hover düğmesi 20px'lik bir hedef; menü ise HÜCRENİN
  // TAMAMINI hedef yapar ve veri ızgaralarında zaten beklenen jesttir.
  // Viewport koordinatı tutulur (portal + position:fixed), içerik koordinatı
  // değil — menü kaydırmayla birlikte gitmesin, kaydırmada kapansın.
  // Uzun basış menüyü açtıktan SONRA Android Chrome bir de `contextmenu`
  // gönderiyor; bayrak onu bir kez yutar.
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
    // iOS'un seçim balonunu susturmak için: CSS bu özniteliğe bakıyor
    // (`index.css`, yalnız `pointer: coarse`). Sınıf yerine öznitelik,
    // çünkü kabuk üç ayrı bileşende kuruluyor ve hepsine sınıf eklemek
    // birini unutmaya davetiye.
    host.dataset.fcLongpress = "";

    function openAt(td: HTMLTableCellElement, x: number, y: number) {
      const row = td.closest<HTMLElement>("[data-fc-voucher]");
      setMenu({
        x,
        y,
        field: td.dataset.col ?? "",
        // `data-value` ÖNCE: gruplu tablolarda hücreler `title` taşımıyor
        // (ham `title` geç açılır, biçimsizdir ve dokunmatikte hiç
        // açılmaz — bkz. CLAUDE.md). Gerçekleşen tablosunun hücreleri ise
        // zaten `title` taşıyor ve öyle kalıyor.
        value: td.dataset.value ?? td.getAttribute("title") ?? "",
        // Hücre bir maliyet merkezinin ALTINDA mı? P&L ağacında hareket
        // kuyusu merkezi bu öznitelikle işaretliyor; menü buna göre
        // sekmeye özel bir eylem daha basabiliyor.
        costCenter: td.closest<HTMLElement>("[data-fc-cost-center]")?.dataset.fcCostCenter,
        // Fiş satırı mı? Satırın kendisi işaretli (`data-fc-voucher`), yani
        // hangi hücreye sağ tıklanırsa tıklansın fişin kimliği elde.
        // Şirket de gerekli: D365'te fiş numarası ŞİRKET BAZINDA üretilir.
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
      // Tarayıcının kendi menüsü burada işe yaramaz (kopyala/yapıştır bir
      // tablo hücresinde anlamsız), bizimki ise hücreye özgü.
      e.preventDefault();
      // Uzun basış zaten açtıysa ikinci kez açma: Android Chrome basılı
      // tutmanın sonunda `contextmenu` da gönderiyor ve menü yeniden
      // konumlanıp titrerdi.
      if (suppressContextRef.current) {
        suppressContextRef.current = false;
        return;
      }
      openAt(td, e.clientX, e.clientY);
    }

    /* ── Dokunmatikte UZUN BASIŞ ────────────────────────────────────────
       Tablet masaüstü tablosunu görüyor (kırılım 768, iPad portre bile
       üstünde) ve orada tek yol `contextmenu`ydu: Android Chrome basılı
       tutunca onu gönderiyor, iPad Safari çoğunlukla GÖNDERMİYOR — uzun
       basış metin seçme balonunu açıyor. Bu yüzden jest elle kuruluyor.

       İptal koşulları jestin dürüstlüğü: 10px'ten fazla hareket KAYDIRMA
       demektir (menü açılırsa kullanıcı listeyi kaydıramaz olur), erken
       kalkan parmak da normal bir dokunuştur. */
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
        // Titreşim varsa jestin tanındığını söyler; masaüstünde imlecin
        // menüyü açması gibi anlık bir geri bildirim.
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
    // Kaydırma başlarsa basış bir jest değil, kaydırmanın başlangıcıdır.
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

/** Hücrenin görünen metni — başlık (title), soru bağlamı ve gövde aynı
 *  değeri kullansın diye tek yerde. */
export function cellText(row: FixedCostRow, field: FixedCostField): string {
  const value = row[field];
  // Kategori EKRAN ADIYLA basılır (ERP'nin yazım hatalı büyük harfleriyle
  // değil). Tek yerden geçmesi şart: tablo hücresi, arama samanlığı, Excel
  // çıktısı, soru bağlamı ve "bu değere göre filtrele" hepsi buradan okur —
  // ayrı ayrı çevrilseydi kullanıcının gördüğü değerle aradığı değer
  // ayrışırdı. Ham değer verinin kendisinde durmaya devam eder.
  if (field === "category") return categoryLabel(value as string);
  // Maliyet merkezi de EKRAN ADIYLA: ERP'de adlar yenilendi ama eski
  // adlar defterde duruyor (aynı rapor hem "IRAK" hem "IRAQ - OPERATIONS"
  // getirebiliyor). Gerekçe ve sınırlar `costCenterLabels.ts`te.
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
  // PBI boş boyutları "N/A" yazar; burada em-dash — tabloda göz gürültüsü
  // yapmadan "değer yok" der.
  if (text === "") return <span className="text-muted-foreground/50">—</span>;
  if (highlight.length === 0) return text;
  return <HighlightedText text={text} tokens={highlight} />;
}

/**
 * Eşleşen parçaları işaretler. Ofsetler KATLANMIŞ metinde bulunur ve ham
 * metne uygulanır — foldTr 1:1 uzunluk koruduğu için bu güvenlidir; egzotik
 * bir kod noktası katlamada uzunluğu değiştirirse hücre işaretlenmeden
 * basılır (satır yine eşleşir, yalnızca boyama atlanır: kaymış bir vurgu,
 * hiç vurgu olmamasından kötüdür).
 */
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
      // UA'nın sarısı değil: accent.tint bir CSS değişkeni ifadesidir,
      // palet/tema değişince kendiliğinden yeniden boyanır.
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

/** Tutarlar kuruşuyla okunur (PBI'daki "Tutar (RPB)" kolonu gibi) —
 *  `formatCurrency` varsayılanı 0 basamak olduğu için ayrı tutuldu.
 *  Locale sabit DEĞİL: KPI kartları getNumberLocale ile basıyor; burası
 *  tr-TR'de kalsaydı İngilizce sayfada kart "1,648,376", hücre "1.648.376"
 *  yazardı (ölçüldü). */
function formatUsd(n: number): string {
  return new Intl.NumberFormat(getNumberLocale(), {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(n);
}

/** Saf sıralama yardımcısı — sayısal alanlar sayısal, metin alanları
 *  Türkçe collator ile. Tarihler ISO olduğu için metin sıralaması doğrudur. */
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
