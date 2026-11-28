import * as React from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import ChartBarBigIcon from "@hugeicons/core-free-icons/ChartBarBigIcon";
import Clock01Icon from "@hugeicons/core-free-icons/Clock01Icon";
import Copy01Icon from "@hugeicons/core-free-icons/Copy01Icon";
import { Sheet, SheetContent, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { AccentIconBadge, TONE_FORECAST } from "@/freight/components/details/AccentIconBadge";
import { RichTooltip } from "@/freight/components/common/RichTooltip";
import { useLocale } from "@/hooks/useLocale";
import { formatAccountingCurrency, formatCurrency, formatNumber } from "@/freight/lib/format";
import type { Point, SeriesColors } from "@/freight/components/dashboard/pnlPoint";
import {
  BudgetDetailTable,
  RealizedDetailTable,
} from "@/freight/components/dashboard/PnlDetailTables";
import { usePnlScope } from "@/freight/data/pnlScope";
import { usePnlData } from "@/freight/lib/pnl/pnlStore";
import { PnlStatementView } from "@/freight/components/dashboard/PnlStatementView";
import { Segmented } from "@/freight/components/common/Segmented";
import { cn } from "@/lib/utils";

/**
 * Aylık P&L detay paneli — sağdan açılır, GENİŞLİĞİ AYARLANABİLİR.
 *
 * ─── NEDEN PANEL, NEDEN SEKME DEĞİL ──────────────────────────────────────
 *
 * İlk sürümde iki tablo bir SEGMENTED ile ayrılmıştı; istek üzerine
 * ALT ALTA konuldu. Sebep okuma sırası: bu bir rapor, iki ayrı görünüm
 * değil. Sekme, "planla gerçekleşeni karşılaştır" işini kullanıcının
 * hafızasına havale ediyordu — iki bölüm aynı kaydırıcıda olunca göz
 * yukarı bakarak karşılaştırıyor.
 *
 * Bölümü söyleyen şey YAPIŞKAN BÖLÜM ŞERİDİ: her tablonun üstünde
 * kaydırma boyunca tepede kalan, seri rengini ve çizgi desenini (düz /
 * kesikli) taşıyan bir bant. Sekmelerin yaptığı işi sekmesiz yapar.
 *
 * ─── YÜZEY ───────────────────────────────────────────────────────────────
 *
 * `.fc-surface` düzlem token'larını `--card`tan türetiyor ve `--card`,
 * `--popover` ile İKİ TEMADA DA aynı değerde — yani `--plane-0` tam olarak
 * sheet'in kendi zemini oluyor, plane-1/2 de marka tonunda yükseliyor.
 * Bu sınıf olmadan `:root` merdiveni `--background`a karışır (koyu temada
 * 0.145) ama sheet `--popover`dır (0.205): "yükselen" her yüzey gövdeden
 * KOYU çizilir, yani hiyerarşi ters döner — üstelik açık temada görünmeden.
 *
 * ⚠️ İç kırılımlar KAPSAYICI sorgusudur (`@container/pnldetail`): panelin
 * genişliği kullanıcının sürüklediği bir değer, pencereden bağımsız.
 *
 * ─── GENİŞLİK ────────────────────────────────────────────────────────────
 *
 * `MIN_W` = TÜM KOLONLARIN SIĞDIĞI genişlik. Ölçüm (TR bağlayıcı, hücrede
 * `$` basılmıyor ve başlıklar iki satıra sarabiliyor): ay rayı 116 +
 * 5 metrik kolon × 120 (en geniş gövde `1.026.378.030` ≈ 85px + hayalet
 * parantez + `px-3.5`) = 716 tablo; + `px-5` × 2 (40) + kaydırma oluğu (12)
 * = 768 → taban 780.
 *
 * Bunun sonucu: kullanıcının sürükleyebildiği HİÇBİR genişlikte yatay
 * kaydırma çubuğu oluşamaz. Sürükleme raporu yalnızca BÜYÜTMEK için var.
 * Ölçü sarmalayıcısı `max-w-[68.75rem]` ile kapalı — fazla genişlik marj
 * olur, 200px'lik para kolonları değil.
 */

/* v2: taban 520 → 780 oldu. Eski anahtardaki 520 gibi bir değer yeni
   tabana kırpılıp paneli hep en dar hâlinde açıyordu — kullanıcı
   "varsayılan genişlik çok düşük" derken bunu görüyordu. Yeni anahtar,
   bir kez kaydedilmiş eski daralığı taşımaz. */
const STORAGE_KEY = "tyrotrade-pnl-drawer-w2";
/** Tüm kolonların kırpılmadan sığdığı genişlik — panelin var oluş şartı. */
const MIN_W = 780;
/** Sığma genişliğinin belirgin üstü: tablo rahat nefes alsın, kolonlar
 *  kenarlara yapışmasın. 1440'lık bir ekranda panonun ~1/4'ü görünür
 *  kalır — panelin işi okumak, arkayı seyretmek değil. */
const DEFAULT_W = 1080;
/** Pencerenin kenarında bırakılan pay — panel ekranı tamamen yutmasın. */
const EDGE_GAP = 72;
/** Klavyeyle bir adım. Shift dört katı. */
const STEP = 24;

export function PnlDetailDrawer({
  open,
  onOpenChange,
  fy,
  points,
  hasBudget,
  focusMonthKey,
  colors,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  fy: string;
  points: Point[];
  hasBudget: boolean;
  /** Grafikte tıklanan ay — panel oraya kaydırır ve satırı işaretler. */
  focusMonthKey?: string | null;
  colors: SeriesColors;
}) {
  const { t } = useLocale();
  const scrollerRef = React.useRef<HTMLDivElement | null>(null);
  const dragging = React.useRef(false);
  /* İKİ GÖRÜNÜM (2026-09-29, istek üzerine): Liste = ay ay iki tablo,
     P&L Tablosu = sunumun segment bazlı slaydı. İkincisi yalnız sunumda
     `Monthly P&L` + `YTD P&L` sayfaları olan yılda var (bugün 26-27);
     yoksa sekme şeridi HİÇ çizilmez — boş bir sekme olmayan bir veriyi
     vaat ederdi. Seçim kalıcı DEĞİL: bir konum, tercih değil. */
  const { data: PNL, scoped } = usePnlScope(), statements = usePnlData().data?.statements, statement = scoped ? null : (statements?.[fy] ?? null);
  const [view, setView] = React.useState<"list" | "statement">("list");
  const shownView = statement ? view : "list";

  // Kayıtlı genişlik BİR KEZ, tembel okunur.
  const [width, setWidth] = React.useState(() => {
    try {
      const n = Number(window.localStorage.getItem(STORAGE_KEY));
      return Number.isFinite(n) && n > 0 ? n : DEFAULT_W;
    } catch {
      return DEFAULT_W; /* özel pencere / kapalı depo */
    }
  });

  /* Pencere ölçüsü DİNLENİR. Kırpmayı yalnız render'da yapmak yetmiyordu:
     hiçbir şey yeniden render etmediği için küçülen pencerede panel ekranın
     dışında asılı kalıyordu. */
  const [vw, setVw] = React.useState(() => window.innerWidth);
  React.useEffect(() => {
    if (!open) return;
    const on = () => setVw(window.innerWidth);
    window.addEventListener("resize", on, { passive: true });
    return () => window.removeEventListener("resize", on);
  }, [open]);

  const maxW = Math.max(MIN_W, vw - EDGE_GAP);
  /* Kırpma RENDER'DA, state'te değil: kaydedilmiş geniş bir değer dar
     ekranda paneli dışarı taşırdı, ama tercihi kalıcı olarak küçültmek de
     istemiyoruz — pencere büyüyünce eski genişliğine dönsün. */
  const shownWidth = Math.min(maxW, Math.max(MIN_W, Math.round(width)));

  const persist = React.useCallback((w: number) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, String(w));
    } catch {
      /* yazılamazsa oturum boyunca geçerli kalır */
    }
  }, []);

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    dragging.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    // Sürüklerken tablonun tamamı seçilmesin.
    document.body.style.userSelect = "none";
  };
  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging.current) return;
    // Panel sağa yaslı: genişlik = pencerenin sağ kenarı − imleç.
    setWidth(window.innerWidth - e.clientX);
  };
  const endDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging.current) return;
    dragging.current = false;
    e.currentTarget.releasePointerCapture(e.pointerId);
    document.body.style.userSelect = "";
    persist(shownWidth);
  };
  /** Klavye: sol genişletir (panel sağa yaslı), Shift dört katı,
   *  Home en geniş, End en dar, Enter/Space varsayılan. */
  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const mult = e.shiftKey ? 4 : 1;
    let next: number | null = null;
    if (e.key === "ArrowLeft") next = shownWidth + STEP * mult;
    else if (e.key === "ArrowRight") next = shownWidth - STEP * mult;
    else if (e.key === "Home") next = maxW;
    else if (e.key === "End") next = MIN_W;
    else if (e.key === "Enter" || e.key === " ") next = DEFAULT_W;
    if (next === null) return;
    e.preventDefault();
    const clamped = Math.min(maxW, Math.max(MIN_W, next));
    setWidth(clamped);
    persist(clamped);
  };

  const realizedRows = React.useMemo(
    () => points.filter((p) => p.realized).map((p) => p.realized!),
    [points],
  );
  const budgetRows = React.useMemo(
    () => points.filter((p) => p.budget).map((p) => p.budget!),
    [points],
  );
  /* AY ETİKETLERİ tam hâliyle ("Tem 25") burada yaşıyor — eksenin yılı
     düşürebilmesinin lisansı budur. */
  const labels = React.useMemo(
    () => new Map(points.map((p) => [p.monthKey, p.monthLabel])),
    [points],
  );

  const sums = React.useMemo(() => {
    // `pl` = ÖZETLERİN gerçekleşen P&L'i ve kural çubuğunkiyle AYNI olmak
    // zorunda: Net P&L varsa o, yoksa Realized P&L. Grafikte Net çizilip
    // panelin başlığında Realized durursa aynı ekranda iki toplam olur —
    // ekran görüntüsüyle bildirilen hata tam buydu (çubuk 10.653.840,
    // başlık 13.790.500). Ham Realized P&L kaybolmuyor: tablonun kendi
    // kolonu ve "Yıl toplamı" satırı onu ayrıca gösteriyor.
    const realized = realizedRows.reduce(
      (a, r) => ({
        pl: a.pl + (r.netPlUsd ?? r.plUsd),
        revenue: a.revenue + r.revenueUsd,
        qty: a.qty + r.qtyTons,
        ebitda: a.ebitda + r.ebitdaUsd,
        usesNet: a.usesNet || r.netPlUsd !== null,
      }),
      { pl: 0, revenue: 0, qty: 0, ebitda: 0, usesNet: false },
    );
    const budget = budgetRows.reduce((a, r) => a + r.netPlUsd, 0);
    /* ⚠️ KARŞILAŞTIRMA YTD BÜTÇEYLE (2026-09-29, istek üzerine): *"12 ay
       dolana kadar hep eksi görünecek, gerçek performans değerlendirmesi
       olmuyor"*. Gerçekleşen yalnız KAPANAN ayları taşıyor; yıllık bütçeyle
       kıyaslamak iki ayın kârını on iki ayın planıyla ölçmekti (−%83).
       YTD = gerçekleşeni OLAN ayların bütçesi — aynı aylar, aynı pencere.
       Yıllık toplam kaybolmuyor: bütçe bölümünün şeridi onu yazıyor. */
    const realizedMonths = new Set(realizedRows.map((r) => r.monthKey));
    const budgetYtd = budgetRows
      .filter((r) => realizedMonths.has(r.monthKey))
      .reduce((a, r) => a + r.netPlUsd, 0);
    return { realized, budget, budgetYtd, ytdMonths: realizedMonths.size };
  }, [realizedRows, budgetRows]);

  /* ⚠️ İŞARET YÖNÜ SABİT GİDERLER'İN TERSİDİR ve bu ekranda YAZILI olmak
     zorunda. Orada rakam bir GİDER, fark `bütçe − gerçekleşen` (artı =
     bütçenin altında = iyi). Burada rakam bir KÂR, fark `gerçekleşen −
     bütçe` (artı = planın üstünde = iyi). Aynı yönetici iki ekranı aynı
     oturumda okuyor. */
  const variance = sums.realized.pl - sums.budgetYtd;
  // FARKIN bütçeye oranı, gerçekleşenin değil: kutu FARKIN yanında duruyor
  // ve "gerçekleşen ÷ bütçe" (%179) ile "fark ÷ bütçe" (%79) arasında tam
  // 100 puan var. Okuyanın sorduğu şey bütçenin ne kadar aşıldığı.
  const variancePct = sums.budgetYtd > 0 ? (variance / sums.budgetYtd) * 100 : null;

  // Grafikte tıklanan aya kaydır — sheet açılış animasyonunun ortasında
  // ölçü alınamayacağı için bir kare beklenir.
  React.useEffect(() => {
    if (!open || !focusMonthKey) return;
    const id = requestAnimationFrame(() => {
      scrollerRef.current
        ?.querySelector(`[data-month="${CSS.escape(focusMonthKey)}"]`)
        ?.scrollIntoView({ block: "center" });
    });
    return () => cancelAnimationFrame(id);
  }, [open, focusMonthKey]);

  return (
    <Sheet
      open={open}
      onOpenChange={(o) => {
        // Kapanınca Liste'ye döner: panel bir sonraki açılışta grafikte
        // tıklanan AYA kaydırıyor ve o satır yalnız Liste'de var.
        if (!o) setView("list");
        onOpenChange(o);
      }}
    >
      <SheetContent
        side="right"
        /* ⚠️ `sm:max-w-none` ŞART. Primitifin `SIDE_CLASSES.right`i
            `sm:max-w-sm` (384px) taşıyor ve twMerge onu unprefixed
            `max-w-none` ile TEKİLLEŞTİRMEZ — farklı varyantlar. Sonuç:
            640px üstünde panel inline genişliği ne olursa olsun 384px'e
            KIRPILIYORDU. Genişliğin ayarlanamamasının sebebi buydu. */
        className="fc-surface @container/pnldetail flex w-full max-w-none flex-col gap-0 p-0 sm:max-w-none max-md:!w-full"
        style={{ width: shownWidth }}
      >
        {/* SÜRÜKLEME TUTAMAĞI — çizgi ve tutamak KALICI olarak görünür.
            Hover'da beliren bir tutamak, kullanıcının genişletilebildiğini
            hiç öğrenemeyeceği bir tutamaktır. */}
        <div
          role="separator"
          aria-orientation="vertical"
          aria-label={t("dash.pnl.detailResize")}
          aria-valuenow={shownWidth}
          aria-valuemin={MIN_W}
          aria-valuemax={maxW}
          tabIndex={0}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onDoubleClick={() => {
            setWidth(DEFAULT_W);
            persist(DEFAULT_W);
          }}
          onKeyDown={onKeyDown}
          className={cn(
            "absolute inset-y-0 left-0 z-30 w-2 cursor-col-resize outline-none max-md:hidden",
            "after:absolute after:inset-y-0 after:left-0 after:w-px after:bg-[var(--plane-line)]",
            "before:absolute before:left-px before:top-1/2 before:h-7 before:w-0.5",
            "before:-translate-y-1/2 before:rounded-full before:bg-[var(--plane-line-strong)]",
            "hover:after:bg-[var(--brand-via)] hover:before:bg-[var(--brand-via)]",
            "active:after:bg-[var(--brand-via)] active:before:bg-[var(--brand-via)]",
            "focus-visible:after:bg-[var(--brand-via)] focus-visible:before:bg-[var(--brand-via)]",
          )}
        />

        {/* BAŞLIK — kaydırıcının DIŞINDA. `pr-14`: primitifin kapatma
            düğmesi `absolute top-4 right-4` ve başlık onun altına giriyordu. */}
        <header className="shrink-0 border-b border-[var(--plane-line)] bg-[var(--plane-0)] px-5 pt-5 pb-4 pr-14 max-md:px-4 max-md:pr-12">
          {/* Telefonda sekme kendi satırına sarar (başlık + Kopyala satırı
              390px'e sığmıyor); masaüstünde Kopyala'nın solunda. */}
          <div className="flex items-start gap-3 max-md:flex-wrap max-md:gap-y-2">
            <AccentIconBadge tone={TONE_FORECAST} size="sm">
              <HugeiconsIcon icon={ChartBarBigIcon} size={16} strokeWidth={2} />
            </AccentIconBadge>
            <div className="min-w-0 flex-1">
              <SheetTitle className="text-[0.9375rem] font-semibold leading-snug tracking-tight text-foreground">
                {t("dash.monthly.title")}
              </SheetTitle>
              <SheetDescription className="mt-0.5 text-[0.71875rem] leading-snug">
                {`${fy} · ${t("dash.pnl.scopeNote")}`}
              </SheetDescription>
            </div>
            {/* Görünüm sekmesi Kopyala'nın SOLUNDA (istek üzerine). */}
            {statement && (
              <div role="tablist" aria-label={t("dash.pnl.view.aria")} className="shrink-0 max-md:order-last max-md:basis-full max-md:pl-11">
                <Segmented
                  options={[
                    { value: "list", label: t("dash.pnl.view.list") },
                    { value: "statement", label: t("dash.pnl.view.statement") },
                  ]}
                  value={shownView}
                  onChange={(v) => {
                    setView(v as "list" | "statement");
                    scrollerRef.current?.scrollTo({ top: 0 });
                  }}
                  itemClassName="h-7 px-3 [@media(pointer:coarse)]:min-h-9"
                  itemProps={(value, active) => ({
                    role: "tab",
                    "aria-selected": active,
                    "aria-controls": "pnl-detail-panel",
                    tabIndex: active ? 0 : -1,
                  })}
                />
              </div>
            )}
            <CopyButton
              fy={fy}
              realizedRows={realizedRows}
              budgetRows={budgetRows}
              labels={labels}
            />
          </div>

          <SummaryStrip
            hasBudget={hasBudget}
            colors={colors}
            sums={sums}
            variance={variance}
            variancePct={variancePct}
          />

          {hasBudget && (
            <p className="mt-2 text-[0.6875rem] leading-snug text-foreground/[0.45]">
              {t("dash.pnl.varianceNote")}
            </p>
          )}
        </header>

        {/* TEK KAYDIRICI. İki bölüm arasındaki ayrım `divide-y` + opak
            bölüm şeridi + 20px çıplak plane-0'dır; ek bir kart çerçevesi
            YOK — düzlem adımının kendisi ayırıcıdır. */}
        <div
          ref={scrollerRef}
          id="pnl-detail-panel"
          role={statement ? "tabpanel" : undefined}
          className="min-h-0 flex-1 divide-y divide-[var(--plane-line-soft)] overflow-auto overscroll-contain bg-[var(--plane-0)] [scrollbar-gutter:stable]"
        >
          {shownView === "statement" && statement ? (
            <div className="px-5 py-5 max-md:px-4">
              <PnlStatementView statement={statement} />
            </div>
          ) : (
          <>
          {/* BÜTÇE ÖNCE — grafiğin, efsanenin ve balonun sırasıyla aynı.
              Aktarım yoksa da ÇİZİLİR: gizlemek başka bir soruya cevap
              verirdi ("bu panelde bütçe görünümü yok"), gerçek olan "bu
              yılın bütçe aktarımı yok". */}
          <Section
            kind="budget"
            colors={colors}
            count={hasBudget ? budgetRows.length : null}
            total={hasBudget ? sums.budget : null}
            fy={fy}
          >
            {hasBudget && budgetRows.length > 0 ? (
              <BudgetDetailTable
                rows={budgetRows}
                labels={labels}
                focusMonthKey={focusMonthKey}
                caption={`${t("dash.monthly.title")} — ${t("dash.pnl.tabBudget")} — ${fy}`}
                groups={PNL[fy]?.segmentGroups}
              />
            ) : (
              <PendingBox
                title={t("dash.pnl.pendingBudgetTitle").replace("{fy}", fy)}
                note={t("dash.pnl.pendingBudget").replace("{fy}", fy)}
              />
            )}
          </Section>

          <Section
            kind="realized"
            colors={colors}
            count={realizedRows.length}
            total={sums.realized.pl}
            totalIsNetPl={sums.realized.usesNet}
            fy={fy}
          >
            {realizedRows.length > 0 ? (
              <RealizedDetailTable
                rows={realizedRows}
                labels={labels}
                focusMonthKey={focusMonthKey}
                caption={`${t("dash.monthly.title")} — ${t("dash.pnl.tabRealized")} — ${fy}`}
                /* ⚠️ Grup listesi AKTARIMDAN okunur, prop olarak yukarıdan
                   taşınmaz: `points` zaten `fy`nin kaydından türüyor ve
                   ikinci bir yol açmak, kartın sıralamasıyla tablonun
                   kırılımının sessizce ayrışması demekti. Bütçe tablosuna
                   BİLEREK geçilmiyor — gerekçesi `buildSegTree`de yazılı. */
                groups={PNL[fy]?.segmentGroups}
              />
            ) : (
              <PendingBox
                title={t("dash.pnl.pendingYearTitle").replace("{fy}", fy)}
                note={t("dash.pnl.pendingYear").replace("{fy}", fy)}
              />
            )}
          </Section>
          </>
          )}

          <div aria-hidden className="h-[max(1.5rem,env(safe-area-inset-bottom))]" />
        </div>
      </SheetContent>
    </Sheet>
  );
}

/* ─────────── Bölüm ─────────── */

/**
 * Bir bölüm — yapışkan şerit + içerik.
 *
 * ⚠️ `<section>` HİÇBİR `overflow`/`transform`/`filter`/`contain` TAŞIMAZ:
 * bunlardan biri yapışkanlığın kapsayıcı bloğu olur ve şerit ↔ başlık
 * devri sessizce ölür.
 *
 * Yapışkan matematik: şerit `h-9` (36px) `top-0 z-30`, tablo başlığı
 * `top-9 z-20`. Her yapışkan öğenin yolu kendi kapsayıcı bloğuyla sınırlı
 * (şerit `<section>`, başlık `<table>`), yani birinci bölümün kroması
 * birinci bölümle birlikte çıkar ve ikincinin şeridi `top-0`a çakışmadan
 * gelir. Kardeş `div`'ler olsaydı birinci şerit belge boyunca yapışırdı.
 */
function Section({
  kind,
  colors,
  count,
  total,
  totalIsNetPl,
  children,
}: {
  kind: "realized" | "budget";
  colors: SeriesColors;
  count: number | null;
  total: number | null;
  /** `total` Net P&L'den mi geldi? Başlık bunu etiketler. */
  totalIsNetPl?: boolean;
  fy: string;
  children: React.ReactNode;
}) {
  const { t, locale } = useLocale();
  const color = kind === "budget" ? colors.budgetPos : colors.pos;
  const known = count !== null && total !== null;
  return (
    <section aria-labelledby={`pnl-sec-${kind}`} className="relative px-5 py-5 max-md:px-4">
      {/* BÖLÜM ŞERİDİ — DOLGUSUZ (istek üzerine, 2026-09-01).
          Renkli bir bant, üstündeki başlıktan ve altındaki tablodan daha
          çok mürekkep taşıyordu; bölümü söylemesi gereken şerit, sayfanın
          en gürültülü öğesi oluyordu. Palet artık ÜÇ ince yerde: nişan
          çizgisi, başlığın mürekkebi ve altındaki 2px kural. Zemin
          panelin kendi yüzeyi.

          ⚠️ ZEMİN OPAK KALMAK ZORUNDA (`--plane-0` = `--card`): şerit
          YAPIŞKAN ve saydam bir zeminde altından kayan satırların
          rakamları içinden geçerdi — Sabit Giderler'de ölçülmüş hata. */}
      <div
        className="sticky top-0 z-30 -mx-5 mb-2.5 flex h-9 items-center gap-2.5 bg-[var(--plane-0)] px-5 max-md:-mx-4 max-md:px-4"
        style={{
          boxShadow: `inset 0 -2px 0 0 ${known ? color : "var(--plane-line)"}`,
        }}
      >
        {/* Nişan bir 2px ÇİZGİdir, nokta değil: grafikteki düz/kesikli
            ayrımını nokta kodlayamaz ve okuyucu bölümü eğriyle
            eşleştiremezdi. Kart efsanesi, bölüm şeridi ve ipucu balonu
            aynı glifi kullanıyor. */}
        <span
          aria-hidden
          className="h-0 w-5 shrink-0"
          style={{
            borderTopWidth: 2,
            borderTopStyle: kind === "budget" ? "dashed" : "solid",
            borderTopColor: known ? color : "var(--pl-neutral)",
          }}
        />
        <h3
          id={`pnl-sec-${kind}`}
          lang={locale}
          className="text-[0.625rem] font-bold uppercase tracking-[0.13em]"
          style={known ? { color } : undefined}
        >
          {t(kind === "budget" ? "dash.pnl.tabBudget" : "dash.pnl.tabRealized")}
          {/* Başlıktaki rakam Net P&L'e geçtiyse SÖYLENİR — aynı tabloda
              iki ölçü var ve hangisinin toplandığı belirsiz kalmamalı. */}
          {kind === "realized" && totalIsNetPl && (
            <span className="ml-1.5 font-semibold opacity-70">
              · {t("dash.pnl.realizedNetPl")}
            </span>
          )}
        </h3>
        <span className="text-[0.65625rem] tabular-nums text-foreground/[0.55]">
          {known ? t("dash.pnl.monthCount").replace("{n}", String(count)) : "—"}
        </span>
        <span
          className="ml-auto text-[0.78125rem] font-bold tabular-nums"
          style={known ? { color } : undefined}
        >
          {known ? formatCurrency(total, "USD", { maximumFractionDigits: 0 }) : "—"}
        </span>
      </div>
      {children}
    </section>
  );
}

/** Aktarımı olmayan bölümün yerine geçen kutu — "boş" değil "henüz yok". */
function PendingBox({ title, note }: { title: string; note: string }) {
  return (
    <div className="max-w-[68.75rem] rounded-xl border border-dashed border-[var(--plane-line)] bg-[var(--plane-1)] px-4 py-7 text-center">
      <HugeiconsIcon
        icon={Clock01Icon}
        size={20}
        strokeWidth={1.75}
        className="mx-auto text-foreground/[0.45]"
      />
      <p className="mt-2.5 text-[0.8125rem] font-semibold text-foreground">{title}</p>
      <p className="mt-1 text-balance text-[0.75rem] text-muted-foreground">{note}</p>
    </div>
  );
}

/* ─────────── Özet şeridi ─────────── */

/**
 * Başlığın altındaki dört kutu — "bu yıl ne oldu" sorusu üç bloğu birden
 * okumadan cevaplansın diye.
 *
 * Bütçe yoksa dördü de OLGU olur (P&L · ciro · miktar · EBITDA), kenar
 * çizgileri nötre düşer ve fark notu hiç basılmaz: karşılaştıracak bir
 * şey olmadığında karşılaştırma diline girmek yalan olurdu.
 */
function SummaryStrip({
  hasBudget,
  colors,
  sums,
  variance,
  variancePct,
}: {
  hasBudget: boolean;
  colors: SeriesColors;
  sums: {
    realized: { pl: number; revenue: number; qty: number; ebitda: number; usesNet: boolean };
    budget: number;
    budgetYtd: number;
    ytdMonths: number;
  };
  variance: number;
  variancePct: number | null;
}) {
  const { t, locale } = useLocale();
  const acct = (v: number) => formatAccountingCurrency(v, "USD", { maximumFractionDigits: 0 });
  const varInk = variance < 0 ? "var(--pl-neg)" : "var(--pl-pos)";

  const tiles = hasBudget
    ? [
        /* BÜTÇE ÖNCE: kartın grafiği, efsanesi, balonu ve bu panelin
           tabloları da o sırada. Fark HESABI değişmez — hâlâ
           `gerçekleşen − bütçe`. */
        {
          key: "b",
          label: t("dash.pnl.budgetYtd"),
          value: acct(sums.budgetYtd),
          border: colors.budgetPos,
          tip: t("dash.pnl.budgetYtdNote")
            .replace("{n}", String(sums.ytdMonths))
            .replace("{fy}", acct(sums.budget)),
        },
        /* Kutu `sums.realized.pl`'i basıyor ve o artık Net P&L kuralına
           bağlı — etiket de onu söylemeli, yoksa bütçeyle karşılaştırılan
           rakamın hangi ölçü olduğu kaybolur. */
        {
          key: "r",
          label: sums.realized.usesNet
            ? `${t("dash.pnl.tabRealized")} · ${t("dash.pnl.realizedNetPl")}`
            : t("dash.pnl.tabRealized"),
          value: acct(sums.realized.pl),
          border: colors.pos,
        },
        {
          key: "v",
          label: t("dash.pnl.variance"),
          value: acct(variance),
          border: varInk,
          ink: varInk,
          tip: t("dash.pnl.varianceNote"),
        },
        {
          key: "p",
          label: t("dash.pnl.variancePct"),
          value:
            variancePct === null
              ? "—"
              : `${variancePct > 0 ? "+" : ""}${formatNumber(Math.round(variancePct))}%`,
          border: variancePct === null ? "var(--plane-line-strong)" : varInk,
          ink: variancePct === null ? undefined : varInk,
          /* Bu kutu FARKIN yanında duruyor ve "bütçenin %'si" iki türlü
             okunabiliyordu: farkın bütçeye oranı (%79) mı, gerçekleşenin
             bütçeye oranı (%179) mı? İkisi arasında tam 100 puan var.
             Balon hangisi olduğunu bir örnekle söylüyor. */
          tip: t("dash.pnl.variancePctNote"),
        },
      ]
    : [
        {
          key: "pl",
          label: sums.realized.usesNet ? t("dash.pnl.realizedNetPl") : t("dash.pnl.pl"),
          value: acct(sums.realized.pl),
          border: "var(--plane-line-strong)",
        },
        { key: "rev", label: t("dash.pnl.revenue"), value: acct(sums.realized.revenue), border: "var(--plane-line-strong)" },
        { key: "qty", label: t("dash.pnl.qty"), value: formatNumber(sums.realized.qty, 2), border: "var(--plane-line-strong)" },
        { key: "eb", label: t("dash.pnl.ebitda"), value: acct(sums.realized.ebitda), border: "var(--plane-line-strong)" },
      ];

  return (
    <div className="grid grid-cols-2 gap-2 pt-4 @[560px]/pnldetail:grid-cols-4">
      {tiles.map((tile) => (
        <div
          key={tile.key}
          /* ZEMİN SADE (istek üzerine): `--plane-1` marka tonunda bir
             karışım ve dört kutu yan yana durunca şerit renkli bir bant
             gibi okunuyordu. Kimliği zaten SOL KENAR ÇUBUĞU taşıyor —
             zeminin de aynı işi yapması gerekmiyor. Kenarlık ekleniyor
             ki kutular sade zeminde de kutu olarak dursun. */
          className="min-w-0 rounded-xl border border-[var(--plane-line)] border-l-[0.1875rem] bg-[var(--plane-0)] px-3 py-2.5"
          style={{ borderLeftColor: tile.border }}
        >
          {tile.tip ? (
            <RichTooltip title={tile.label} lead={tile.tip} side="bottom" align="start" width={300}>
              <button
                type="button"
                lang={locale}
                className="flex w-full cursor-help items-center gap-1 truncate text-left text-[0.625rem] font-bold uppercase tracking-[0.13em] text-foreground/[0.55] outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
              >
                {tile.label}
                <span aria-hidden className="text-[0.6875rem] leading-none opacity-70">
                  ⓘ
                </span>
              </button>
            </RichTooltip>
          ) : (
            <div
              lang={locale}
              className="truncate text-[0.625rem] font-bold uppercase tracking-[0.13em] text-foreground/[0.55]"
            >
              {tile.label}
            </div>
          )}
          <div
            className="mt-1 text-[1rem] font-bold leading-tight tabular-nums"
            style={tile.ink ? { color: tile.ink } : undefined}
          >
            {tile.value}
          </div>
        </div>
      ))}
    </div>
  );
}

/* ─────────── Panoya kopyala ─────────── */

/**
 * TSV üretir — ekran görüntüsü aranamaz ve bir bilete yapıştırılamaz.
 *
 * ⚠️ Değerler BİRİM TAŞIYARAK kopyalanır (`$` korunur), ekranın aksine:
 * yapıştırılan metnin yanında birimi taşıyan bir kolon başlığı yok.
 * `PnlGroupTable`'daki `data-value` kuralının aynısı.
 */
function CopyButton({
  fy,
  realizedRows,
  budgetRows,
  labels,
}: {
  fy: string;
  realizedRows: readonly { monthKey: string; qtyTons: number; revenueUsd: number; plUsd: number; fixCostUsd: number; ebitdaUsd: number; netPlUsd: number | null }[];
  budgetRows: readonly { monthKey: string; budgetAmountUsd: number; budgetQtyTons: number; netPlUsd: number }[];
  labels: Map<string, string>;
}) {
  const { t } = useLocale();
  const [copied, setCopied] = React.useState(false);
  React.useEffect(() => {
    if (!copied) return;
    const id = setTimeout(() => setCopied(false), 1600);
    return () => clearTimeout(id);
  }, [copied]);

  const copy = async () => {
    const acct = (v: number) => formatAccountingCurrency(v, "USD", { maximumFractionDigits: 0 });
    const qty = (v: number) => formatNumber(v, 2);
    // BÜTÇE ÖNCE — ekrandaki sıranın aynısı. Panoya yapıştırılan döküm
    // ekranla ayrışsaydı iki yüzeyi karşılaştıran kişi aynı raporu iki
    // farklı sırada okurdu.
    const lines: string[] = [`${t("dash.monthly.title")} — ${fy} · ${t("dash.pnl.scopeNote")}`];
    if (budgetRows.length) {
      lines.push(
        "",
        t("dash.pnl.tabBudget"),
        [t("dash.pnl.month"), t("dash.pnl.budgetAmount"), t("dash.pnl.budgetQty"), t("dash.pnl.netPl")].join("\t"),
        ...budgetRows.map((r) =>
          [labels.get(r.monthKey) ?? r.monthKey, acct(r.budgetAmountUsd), qty(r.budgetQtyTons), acct(r.netPlUsd)].join("\t"),
        ),
      );
    }
    // Net P&L kolonu tabloya eklendiyse döküme de eklenir — panoya
    // yapıştırılan metin ekranla ayrışmamalı. Kolonu taşımayan yıllarda
    // hücre BOŞ kalır (0 değil), tablodaki davranışın aynısı.
    lines.push(
      "",
      t("dash.pnl.tabRealized"),
      [t("dash.pnl.month"), t("dash.pnl.totalQty"), t("dash.pnl.revenue"), t("dash.pnl.pl"), t("dash.pnl.fixCost"), t("dash.pnl.ebitda"), t("dash.pnl.realizedNetPl")].join("\t"),
      ...realizedRows.map((r) =>
        [labels.get(r.monthKey) ?? r.monthKey, qty(r.qtyTons), acct(r.revenueUsd), acct(r.plUsd), acct(r.fixCostUsd), acct(r.ebitdaUsd), r.netPlUsd === null ? "" : acct(r.netPlUsd)].join("\t"),
      ),
    );
    try {
      await navigator.clipboard?.writeText(lines.join("\n"));
      setCopied(true);
    } catch {
      /* pano reddederse sessiz kal — kullanıcı zaten ekranda okuyor */
    }
  };

  return (
    <button
      type="button"
      onClick={copy}
      className="inline-flex h-7 shrink-0 items-center gap-1.5 rounded-full border border-[var(--plane-line)] bg-[var(--plane-0)] px-2.5 text-[0.6875rem] font-semibold text-foreground/[0.55] outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-brand/40 [@media(pointer:coarse)]:h-9 [@media(pointer:coarse)]:px-3"
    >
      <HugeiconsIcon icon={Copy01Icon} size={13} strokeWidth={2} aria-hidden />
      {copied ? t("dash.pnl.copied") : t("dash.pnl.copy")}
    </button>
  );
}
