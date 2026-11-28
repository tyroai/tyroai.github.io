import * as React from "react";
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  ReferenceLine,
  Tooltip,
} from "recharts";
import { HugeiconsIcon } from "@hugeicons/react";
import ChartBarBigIcon from "@hugeicons/core-free-icons/ChartBarBigIcon";
import Clock01Icon from "@hugeicons/core-free-icons/Clock01Icon";
import { ArrowRight } from "@/freight/icons";
import { useReducedMotion } from "motion/react";
import { BentoTile } from "./BentoTile";
import { TONE_FORECAST } from "@/freight/components/details/AccentIconBadge";
import {
  useBrandAccent,
  useResolvedBrandAccent,
  resolveBrandVar,
} from "@/freight/hooks/useBrandAccent";
import { PnlDetailDrawer } from "@/freight/components/dashboard/PnlDetailDrawer";
import { buildPnlPoints, pnlTotals, type Point } from "@/freight/components/dashboard/pnlPoint";
import { useLocale } from "@/hooks/useLocale";
import {
  formatAccountingCurrency,
  formatCompactCurrency,
  formatCurrency,
  formatNumber,
} from "@/freight/lib/format";
import { cn } from "@/lib/utils";
import { usePnlScope } from "@/freight/data/pnlScope";
import {
  type BudgetPnlMonth,
  type RealizedPnlMonth,
} from "@/freight/data/pnlExports";

/**
 * E.M Bakış "Aylık P&L Performansı".
 *
 * Kaynak: Power BI'ın kendi hesapladığı aylık aktarımlar
 * (`data/pnlExports.ts`, `scripts/build-pnl-exports.py` ile üretilir) — canlı
 * Dataverse türetmesi DEĞİL. Sebep: K&Z kuralları PBI tarafında yaşıyor ve
 * aynı soruya ikinci bir cevap üretmek istemiyoruz.
 *
 * Mali yıl sayfanın ÜST filtresinden gelir (dönem tek yerden seçilsin). Ama o
 * filtre trader/segment de taşıyor ve statik bir aktarım onlara göre
 * süzülemez — kart bunu altyazıda söyler, yoksa rakam filtrelenmiş sanılır.
 *
 * İki sekme, ikisi de aynı ölçekte tek bir seri çiziyor: gerçekleşen aylık
 * P&L ve bütçelenen aylık net P&L. Diğer kolonlar (ciro, miktar, sabit gider,
 * EBITDA, bütçe tutarı) Grafik'te ipucu balonunda, Detay'da kolon olarak.
 *
 * Verisi olmayan dönem "boş" değil "HENÜZ DOLMADI" olarak gösterilir —
 * bkz. `PendingSkeleton`.
 */

export function PnlExportChart({
  fy,
  onSelectFy,
  span,
}: {
  /** Sayfanın üst filtresindeki mali yıl (ör. "25-26"). Kartın kendi yıl
   *  seçicisi YOK — dönem tek yerden seçilir. */
  fy: string;
  /** Üst filtredeki mali yılı değiştirir — boş dönem kartındaki kısayol. */
  onSelectFy?: (fy: string) => void;
  span?: string;
}) {
  const { t, locale } = useLocale();
  const accent = useResolvedBrandAccent();
  /* Grafik/Detay ve Gerçekleşen/Bütçe anahtarlarının İKİSİ DE kalktı
     (2026-08-31, istek üzerine): iki seri artık tek grafikte, detay ise
     sağdan açılan panelde. Kartta kalan tek karar "detayı aç". */
  const [detailOpen, setDetailOpen] = React.useState(false);
  /* Grafikte tıklanan ay. recharts kendi tıklamasını kartın İÇİNDEKİ
     sarmalayıcıya bağlıyor, yani ref kartın işleyicisi kabarmadan ÖNCE
     doluyor — sıralama hilesi gerekmiyor. */
  const pendingMonth = React.useRef<string | null>(null);
  const [focusMonth, setFocusMonth] = React.useState<string | null>(null);
  const reduceMotion = useReducedMotion();

  const openDetail = React.useCallback((month: string | null) => {
    setFocusMonth(month);
    setDetailOpen(true);
  }, []);
  /* DOKUNMATİKTE BİR KAYIP YOK: tablette grafiğe dokunmak önce balonu
     gösterir, sonra paneli açar — ve panel tam o AYA kaydırılmış, satırı
     işaretlenmiş hâlde gelir; o satır balonun taşıdığı her rakamı tam
     hassasiyetle taşır. Kartın kenarına dokunmak paneli baştan açar. */
  const handleCardClick = React.useCallback(() => {
    openDetail(pendingMonth.current);
    pendingMonth.current = null;
  }, [openDetail]);

  const colors = React.useMemo(
    () => ({
      pos: resolveBrandVar("--series-realized", "#10b981"),
      neg: resolveBrandVar("--series-realized-neg", "#be123c"),
      budgetPos: resolveBrandVar("--series-projected", accent.via),
      budgetNeg: resolveBrandVar("--series-projected-neg", "#f43f5e"),
    }),
    [accent]
  );

  const { data: PNL, status } = usePnlScope(), year = PNL[fy];
  // Üst filtreden aktarımı olmayan bir mali yıl seçilebilir (ör. 26-27). Veri Dataverse'ten
  // okunurken ya da okunamadığında bu "hesaplanmadı" DEĞİL — o iki durum ayrı cümleyle söylenir
  // (`dash.pnl.loading*` / `dash.pnl.error*`).
  const yearMissing = status === "ready" && !year;
  /* Bütçe aktarımı yoksa kart BOŞALMAZ — gerçekleşen serisi tek başına
     çizilir ve efsanede bütçe hiç görünmez. Eskiden bu durum ayrı bir
     sekmenin boş ekranıydı; tek grafikte "yarısı yok" diye tamamını
     gizlemek yanlış olurdu. */
  const budgetMissing = false;
  // Veri yok = "boş" değil, "henüz dolmadı". İskelet + ortada bilgi kartı;
  // metin dönemin kendisini söyler, kaynağın adını değil.
  const pending = status !== "ready" ? { title: t(`dash.pnl.${status}Title`), note: t(`dash.pnl.${status}Note`) } : yearMissing
    ? {
        title: t("dash.pnl.pendingYearTitle").replace("{fy}", fy),
        note: t("dash.pnl.pendingYear").replace("{fy}", fy),
      }
    : budgetMissing
      ? {
          title: t("dash.pnl.pendingBudgetTitle").replace("{fy}", fy),
          note: t("dash.pnl.pendingBudget").replace("{fy}", fy),
        }
      : null;
  // Kart "boş ekran"la bırakmasın: verisi olan en güncel dönem varsa oraya
  // götürmeyi önerir (bütçe eksikse o yıl bütçesi OLAN en güncel dönem).
  const jumpTo = React.useMemo(() => {
    if (!yearMissing && !budgetMissing) return null;
    const candidates = Object.keys(PNL)
      .filter((y) => (yearMissing ? true : !!PNL[y].budget))
      .sort()
      .reverse();
    return candidates.find((y) => y !== fy) ?? null;
  }, [yearMissing, budgetMissing, fy, PNL]);

  /** Beklenen dönem: "Tem 26 — Haz 27". Hangi ayların geleceğini söylemek,
   *  "veri yok" demekten daha çok bilgi taşır. */
  const fyRange = React.useMemo(() => {
    const startYY = Number(fy.split("-")[0]);
    if (!Number.isFinite(startYY)) return fy;
    const mon = (d: Date) =>
      new Intl.DateTimeFormat(locale, { month: "short" }).format(d);
    const from = new Date(2000 + startYY, 6, 1);
    const to = new Date(2000 + startYY + 1, 5, 1);
    return `${mon(from)} ${startYY} — ${mon(to)} ${startYY + 1}`;
  }, [fy, locale]);

  /**
   * İKİ SERİ TEK EKSENDE — bütçe ve gerçekleşen artık ayrı sekmelerde
   * değil, aynı grafikte (istek üzerine, 2026-08-31).
   *
   * Karşılaştırmanın kendisi buydu: iki sekme arasında gidip gelen
   * kullanıcı iki ölçeği kafasında üst üste koymak zorundaydı. Aylar
   * `monthKey` ile BİRLEŞTİRİLİR; bir ayın yalnız bir tarafı varsa öteki
   * `null` kalır ve `connectNulls` olmadığı için çizgi orada KOPAR —
   * eksik ayı sıfırmış gibi çizmek bütçeyi olduğundan düşük gösterirdi.
   */
  /**
   * ÇUBUK KALINLIĞI ÖLÇÜLEN GENİŞLİKTEN TÜRETİLİR.
   *
   * Sabit bir `barSize` iki ucu birden kaçırıyor: dar kartta çiftler
   * birbirine giriyor (380px'te 10,5px ile aylar arası boşluk zaten 0'a
   * inmişti), geniş kartta ise çubuk gereksiz ince kalıyor. İstek "%50
   * daha kalın, sığmıyorsa sığdığı kadar" — yani kalınlık bir SABİT değil,
   * kalan alanın bir FONKSİYONU.
   *
   * ⚠️ `barCategoryGap` burada işe yaramaz: `barSize` açıkken recharts
   * sabit genişliği bandın içine ortalıyor ve kategori boşluğunu
   * artırmak ölçümde hiçbir fark üretmedi (26/34/40% denendi).
   *
   * Hesap: bant = çizim alanı ÷ ay sayısı; bandın %26'sı kategori
   * boşluğu; kalanı iki çubuk + aralarındaki `barGap` paylaşır.
   */
  const plotRef = React.useRef<HTMLDivElement>(null);
  const [plotW, setPlotW] = React.useState(0);
  React.useEffect(() => {
    const el = plotRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(([e]) => setPlotW(e.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const points = React.useMemo<Point[]>(() => buildPnlPoints(year, locale), [year, locale]);

  /** Y ekseni 52px + sağ boşluk 4px (bkz. YAxis width ve margin). */
  const AXIS_W = 56;
  const CAT_GAP = 0.26;
  const BAR_GAP = 2;
  /** Tavan: 10,5px'in %50 fazlası (istek). Taban: eski ince hâl. */
  const BAR_MAX = 15.75;
  const BAR_MIN = 7;
  const barSize = React.useMemo(() => {
    const n = points.length;
    if (plotW <= 0 || n === 0) return 10.5;
    const band = (plotW - AXIS_W) / n;
    const usable = band * (1 - CAT_GAP);
    const fit = (usable - BAR_GAP) / 2;
    // Yarım piksele yuvarlanır: recharts kesirli genişliği aynen çiziyor
    // ve çeyrek piksellik farklar çubukları eşitsiz gösteriyordu.
    const rounded = Math.floor(fit * 2) / 2;
    return Math.max(BAR_MIN, Math.min(BAR_MAX, rounded));
  }, [plotW, points.length]);

  const totals = React.useMemo(() => pnlTotals(points), [points]);
  const hasBudgetSeries = points.some((p) => p.budgetPl !== null);

  return (
    <BentoTile
      title={t("dash.monthly.title")}
      // Altyazı kapsamı açıkça söyler: yıl üst filtreden gelir ama
      // trader/segment süzgeci bu statik aktarıma UYGULANMAZ. Yazmazsak
      // kullanıcı rakamı filtrelenmiş sanır.
      subtitle={`${fy} · ${t("dash.pnl.scopeNote")}`}
      icon={ChartBarBigIcon}
      iconTone={TONE_FORECAST}
      interactive={false}
      span={span}
      /* KARTIN TAMAMI TIKLANABİLİR — ama `role="button"` YOK: ARIA'da
         button rolü "children presentational" taşır, başlık, altyazı ve
         efsane erişilebilirlik ağacından düşerdi. Kart bir FARE KOLAYLIĞI;
         klavye/AT yolu başlıktaki gerçek düğme. */
      className={pending ? undefined : "bento-clickable"}
      onClick={pending ? undefined : handleCardClick}
      headerAction={
        pending ? undefined : (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              openDetail(null);
            }}
            aria-label={t("dash.pnl.detailOpenAria")}
            aria-haspopup="dialog"
            aria-expanded={detailOpen}
            className="inline-flex h-7 shrink-0 items-center gap-1 rounded-full border border-[var(--plane-line)] bg-foreground/[0.02] px-2.5 text-[0.6875rem] font-semibold text-muted-foreground outline-none transition-colors hover:bg-foreground/[0.06] hover:text-foreground focus-visible:ring-2 focus-visible:ring-brand/40 [@media(pointer:coarse)]:h-9 [@media(pointer:coarse)]:px-3"
          >
            {t("dash.pnl.viewDetail")}
            <ArrowRight className="size-3.5" />
          </button>
        )
      }
      // Başlıkta yalnızca görünüm anahtarı var (Grafik / Detay). Mali yıl
      // sayfanın ÜST filtresinden gelir — dönem tek yerden seçilsin diye
      // kartın kendi yıl seçicisi kaldırıldı.
    >
      <div className="flex h-full min-h-[16.25rem] flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* İki serinin TOPLAMI yan yana: efsane ve özet aynı satırda.
              Ayrı bir "Gerçekleşen / Bütçe" anahtarı YOK — ikisi de
              grafikte. */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            {/* BÜTÇE ÖNCE — grafikte de her ayın sol çubuğu bütçe.
                Efsane ile çubuk sırası ayrışsaydı okuyan hangi çubuğun
                hangisi olduğunu efsaneden okuyamazdı. */}
            {hasBudgetSeries && (
              <SeriesTotal
                color={colors.budgetPos}
                label={t("dash.pnl.tabBudget")}
                value={totals.budget}
              />
            )}
            <SeriesTotal
              color={colors.pos}
              label={t("dash.pnl.tabRealized")}
              value={totals.realized}
            />
          </div>
        </div>

        {pending ? (
          <PendingSkeleton
            title={pending.title}
            note={pending.note}
            range={fyRange}
            jumpTo={jumpTo}
            onJump={onSelectFy}
          />
        ) : (
          <div ref={plotRef} className="min-h-[12.5rem] flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={points}
                margin={{ top: 8, right: 4, bottom: 0, left: 0 }}
                barGap={2}
                barCategoryGap="26%"
                onClick={(state: unknown) => {
                  const i = (state as { activeTooltipIndex?: number } | undefined)
                    ?.activeTooltipIndex;
                  pendingMonth.current =
                    typeof i === "number" && points[i] ? points[i].monthKey : null;
                }}
              >
                <CartesianGrid vertical={false} stroke="currentColor" strokeOpacity={0.08} />
                <XAxis
                  dataKey="axisLabel"
                  /* `preserveStartEnd` + `minTickGap`, `interval={0}` DEĞİL:
                     kart daha dar bir yuvaya taşınırsa etiketleri üst üste
                     basmak yerine bir tanesini DÜŞÜRÜR. `tickMargin`
                     etiketleri sıfır referans çizgisinden kaldırır. */
                  interval="preserveStartEnd"
                  minTickGap={4}
                  tickMargin={6}
                  padding={{ left: 4, right: 4 }}
                  tick={{ fontSize: 10, fill: "currentColor", opacity: 0.6 }}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  width={52}
                  tick={{ fontSize: 9, fill: "currentColor", opacity: 0.55 }}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v: number) => formatCompactCurrency(Number(v))}
                />
                <ReferenceLine y={0} stroke="currentColor" strokeOpacity={0.25} />
                <Tooltip
                  /* Kesikli imleç 0.25'te: 0.08'lik ızgaranın üstünde
                     kalsın ama ÜÇÜNCÜ bir seri gibi okunmasın.
                     `isAnimationActive={false}` hareket bütçesi gereği —
                     yumuşatılmış bir balon fare süpürmesi başına ~12
                     animasyon demek. */
                  /* İmleç ŞERİT: çubuk grafiğinde dikey bir çizgi hangi
                     ÇİFTİN okunduğunu söylemez, şerit ayın tamamını
                     işaretler. */
                  cursor={{ fill: "currentColor", fillOpacity: 0.06 }}
                  offset={12}
                  isAnimationActive={false}
                  wrapperStyle={{ outline: "none", zIndex: 30 }}
                  content={<PnlTooltip colors={colors} hasBudgetSeries={hasBudgetSeries} />}
                />
                {/* BÜTÇE ÖNCE: her ayın SOL çubuğu plan, sağdaki
                    gerçekleşen. Sıra efsanede ve balonda da aynı — üç
                    yüzey ayrışsaydı okuyan hangi çubuğun hangisi olduğunu
                    hiçbir yerden okuyamazdı.

                    Çubuk 10.5px (7px'ten %50 kalın, istek üzerine
                    2026-09-04) ve gruplar arası boşluk geniş: 12 ay ×
                    2 çubuk dar bir kartta da birbirine girmesin.
                    `barGap` çift içi, `barCategoryGap` çiftler arası.
                    ⚠️ İkisi AYNI değeri taşımak zorunda — bir çift içinde
                    farklı kalınlıkta iki çubuk, kalınlığı bir büyüklük
                    sanısı doğururdu.

                    ⚠️ ÖLÇÜLDÜ (gerçek render, 24 çubuk): 820px kartta
                    çiftler arası boşluk 2px, çakışma YOK. 380px'lik dar
                    kartta boşluk 0 — çubuklar değiyor ama üst üste
                    binmiyor. `barCategoryGap` bunu DEĞİŞTİRMİYOR: barSize
                    açıkken recharts sabit genişliği bandın içine
                    ortalıyor, kategori boşluğu artırmak ölçümde hiçbir
                    fark üretmedi (26/34/40% denendi, üçünde de aynı). */}
                {hasBudgetSeries && (
                  <Bar
                    dataKey="budgetPl"
                    fill={colors.budgetPos}
                    fillOpacity={0.55}
                    radius={[2, 2, 0, 0]}
                    barSize={barSize}
                    isAnimationActive={!reduceMotion}
                  />
                )}
                <Bar
                  dataKey="realizedPl"
                  fill={colors.pos}
                  radius={[2, 2, 0, 0]}
                  barSize={barSize}
                  isAnimationActive={!reduceMotion}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      <PnlDetailDrawer
        open={detailOpen}
        onOpenChange={setDetailOpen}
        fy={fy}
        points={points}
        hasBudget={hasBudgetSeries}
        focusMonthKey={focusMonth}
        colors={{ pos: colors.pos, budgetPos: colors.budgetPos }}
      />
    </BentoTile>
  );
}

/**
 * Efsane + toplam tek satırda. Ayrı bir `Legend` bileşeni KULLANILMADI:
 * recharts'ın efsanesi yalnız adı yazar, oysa okuyanın ilk sorduğu şey
 * "dönem toplamı ne" — renk, ad ve rakam yan yana durunca grafik altına
 * ikinci bir şerit eklemeye de gerek kalmıyor.
 */
function SeriesTotal({
  color,
  label,
  value,
}: {
  color: string;
  label: string;
  value: number;
}) {
  return (
    <span className="inline-flex items-center gap-1.5">
      {/* Nişan ÇUBUK: grafikteki işaret artık bir çubuk, çizgi nişanı
          (ve bütçedeki kesikli hâli) okuyana olmayan bir mark vaat
          ederdi. */}
      <span
        aria-hidden
        className="h-2.5 w-2 shrink-0 rounded-[0.125rem]"
        style={{ background: color }}
      />
      <span className="text-[0.6875rem] text-muted-foreground">{label}</span>
      <span className="text-[0.6875rem] font-semibold tabular-nums" style={{ color }}>
        {formatCurrency(value, "USD", { maximumFractionDigits: 0 })}
      </span>
    </span>
  );
}

/**
 * Dönemin rakamları henüz yokken kartın hâli.
 *
 * Üç karar, üçü de boş-durum (empty state) iyi pratiğinden:
 *
 * 1. KART İÇİNDE KART YOK. Mesaj, tile'ın kendi yüzeyinde durur; ayrı bir
 *    panel içine alınsaydı hata kutusu gibi okunurdu. Okunabilirliği arka
 *    plana bir maske vererek sağlıyoruz — iskelet ortada silinip kenarlarda
 *    beliriyor, yani "burası şöyle dolacak" mesajı kaybolmadan yazı da
 *    çubukların üstünde ezilmiyor.
 * 2. İKON ÇİZGİ, DOLU DEĞİL. BentoTile'ın kendi başlık ikonu da öyle
 *    (bkz. oradaki "no pill so the headline numbers still lead" notu);
 *    dolu bir gradyan rozet bu kartta tek başına en parlak öge olurdu.
 * 3. TEK BİRİNCİL EYLEM. Başlık → tek cümle → beklenen aralık → bir düğme.
 *    Düğme sessiz (kenarlıklı), çünkü burada asıl mesaj metin; gradyan
 *    dolgu bir "kaydet/indir" vaadi verirdi.
 *
 * İskelet İKİ GÖRÜNÜMDE DE AYNI (kullanıcı isteği): ay etiketli satırlar.
 * Grafik görünümüne özel çubuk iskeleti kalktı — çubukların altındaki ay
 * şeridi mesajı aşağı itiyordu ve iki görünüm arasında geçerken kart yer
 * değiştiriyormuş gibi oluyordu. Satır deseni sabittir, rastgele DEĞİL: her
 * render'da zıplayan bir iskelet "yükleniyor" sanılır. Hareketi azaltma
 * tercihinde nabız tamamen durur.
 */
/** Satır başına çubuk genişlikleri — detay tablosunun kolon ritmi. */
const SKELETON_CELLS = [3, 4, 3, 2];

/** İskeleti ortada eritip kenarlarda bırakan maske — metnin arkası temiz
 *  kalsın ama kartın "grafik" olduğu okunmaya devam etsin. */
const FADE_MASK =
  "radial-gradient(ellipse 62% 58% at 50% 46%, transparent 35%, black 78%)";

function PendingSkeleton({
  title,
  note,
  range,
  jumpTo,
  onJump,
}: {
  title: string;
  note: string;
  /** Beklenen dönem aralığı, ör. "Tem 26 — Haz 27". */
  range: string;
  /** Verisi olan en güncel dönem — varsa kart oraya götürmeyi önerir. */
  jumpTo?: string | null;
  onJump?: (fy: string) => void;
}) {
  const { t, locale } = useLocale();
  const accent = useBrandAccent();
  const reduceMotion = useReducedMotion();
  // Mali yıl Temmuz'da başlar — etiketler gerçek ay adları olsun.
  const months = React.useMemo(
    () =>
      Array.from({ length: 12 }, (_, i) => {
        const d = new Date(2000, (6 + i) % 12, 1);
        return new Intl.DateTimeFormat(locale, { month: "short" }).format(d);
      }),
    [locale]
  );
  const pulse = reduceMotion ? "" : "animate-pulse";

  return (
    <div className="relative flex-1 min-h-[13.125rem]">
      {/* ── Arka plan: kartın kendi düzeninin soluk hâli. Satırlar `flex-1`,
          yani kart hangi yükseklikte olursa olsun boşluğu eşit paylaşırlar —
          grafik görünümü detaydan daha uzun ama alt tarafta ölü alan kalmaz. ── */}
      <div
        className="absolute inset-0 flex flex-col gap-1.5"
        style={{ maskImage: FADE_MASK, WebkitMaskImage: FADE_MASK }}
        aria-hidden
      >
        {months.slice(0, 8).map((m, i) => (
          <div key={i} className="flex-1 min-h-0 flex items-center gap-3">
            <span className="text-[0.625rem] text-muted-foreground/40 w-10 shrink-0">
              {m}
            </span>
            {SKELETON_CELLS.map((w, j) => (
              <div
                key={j}
                className={cn("h-2.5 rounded bg-foreground/[0.07]", pulse)}
                style={{ flex: w, animationDelay: `${(i * 4 + j) * 45}ms` }}
              />
            ))}
          </div>
        ))}
      </div>

      {/* ── Ön plan: mesaj. Kendi kutusu yok; tile'ın yüzeyinde durur. İskelet
          artık altında etiket şeridi taşımadığı için kutunun tam ortasına
          oturur; iki görünümde de aynı yerde. ── */}
      <div className="absolute inset-0 grid place-items-center px-6">
        <div className="flex flex-col items-center text-center max-w-[21.25rem]">
          <HugeiconsIcon
            icon={Clock01Icon}
            size={24}
            strokeWidth={1.75}
            style={{ color: accent.solid }}
            className="opacity-80"
          />
          <p className="mt-3 text-[0.9375rem] font-semibold text-foreground leading-snug">
            {title}
          </p>
          <p className="mt-1.5 text-[0.78125rem] text-muted-foreground leading-relaxed text-balance">
            {note}
          </p>
          <p className="mt-2.5 text-[0.6875rem] tabular-nums text-muted-foreground/55 tracking-wide">
            {range}
          </p>
          {jumpTo && onJump && (
            <button
              type="button"
              onClick={() => onJump(jumpTo)}
              className={cn(
                "group/jump mt-4 inline-flex items-center gap-1.5 h-9 rounded-full px-4",
                "border border-border/70 bg-background/50 backdrop-blur-sm",
                "text-[0.78125rem] font-semibold",
                "transition-colors duration-200 hover:bg-foreground/[0.05]",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
              )}
              style={{ color: accent.solid }}
            >
              {t("dash.pnl.jumpTo").replace("{fy}", jumpTo)}
              <ArrowRight className="size-3.5 transition-transform duration-200 group-hover/jump:translate-x-0.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

interface TooltipProps {
  active?: boolean;
  payload?: Array<{ payload: Point }>;
  colors: { pos: string; budgetPos: string };
  hasBudgetSeries: boolean;
}

/**
 * İpucu balonu — İKİ SERİ, İKİ AYRI BLOK.
 *
 * Eski hâlinde iki seri TEK bir `<dl>` içindeydi: başlıksız, çizgisiz,
 * nişansız — ve "Miktar" iki kez, birebir aynı şekilde basılıyordu. Hangi
 * rakamın hangi eğriye ait olduğu okunamıyordu.
 *
 * Ayrımı dört şey birden yapıyor, hiçbiri tek başına taşıyıcı değil:
 *   ① Bloklar arasında TAM GENİŞLİKTE tek bir çizgi — balondaki tek
 *      tam-genişlik kural olduğu için "bunlar iki farklı şey"den başka
 *      bir anlama gelemez.
 *   ② Blok başına ADLANDIRILMIŞ kaş — çift "Miktar"ı sıfır yeni metinle
 *      çözen şey budur.
 *   ③ 3px'lik seri renginde kenar çubuğu.
 *   ④ Düz/kesikli 2px nişan — kart efsanesindeki ve panel bölüm
 *      şeridindeki glifin AYNISI. Renk görmeyen okuyucu da düz ile
 *      kesikliyi ve iki adlandırılmış bloğu görür.
 *
 * MANŞET HAMLESİ: her bloğun ÇİZİLEN değeri (`plUsd` / `netPlUsd`) `<dl>`
 * listesinden çıkarılıp kaş satırına, sağa yaslı basılıyor — göz imlecin
 * gösterdiği rakama iniyor, eskiden o rakam listenin ortasında ciroyla
 * aynı ağırlıktaydı.
 *
 * ⚠️ SABİT GENİŞLİK (268px), içerik boyu DEĞİL: rakam basamakları
 * değiştikçe boyu değişen bir balon imleç izlerken görünür biçimde
 * titriyor.
 *
 * ⚠️ OPAK zemin (`bg-popover`), yarı saydam + blur DEĞİL: balon iki alan
 * dolgusunun üstünde yüzüyor ve saydamlık 11px'lik rakamların arkasına
 * grafik mürekkebi koyuyordu.
 *
 * ⚠️ Para birimi glifi BURADA KALIR (tablonun aksine): balonda birimi
 * taşıyacak bir kolon başlığı yok.
 */
function PnlTooltip({ active, payload, colors, hasBudgetSeries }: TooltipProps) {
  const { t, locale } = useLocale();
  if (!active || !payload || payload.length === 0) return null;
  const p = payload[0].payload;
  const acct = (v: number) =>
    formatAccountingCurrency(v, "USD", { maximumFractionDigits: 0 });
  const both = !!p.realized && !!p.budget;
  const delta = both ? p.realized!.plUsd - p.budget!.netPlUsd : 0;

  return (
    <div
      role="tooltip"
      className="w-[16.75rem] overflow-hidden rounded-xl border border-[var(--plane-line)] bg-popover shadow-lg"
    >
      {/* ① BAŞLIK — eksenin artık basmadığı YILI taşır, ve fark rozetini. */}
      <div className="flex items-baseline justify-between gap-3 border-b border-[var(--plane-line)] bg-foreground/[0.04] px-3 py-1.5">
        <span className="text-[0.71875rem] font-bold text-foreground">{p.monthLabel}</span>
        {both && (
          <span className="flex items-baseline gap-1">
            <span
              lang={locale}
              className="text-[0.5625rem] font-bold uppercase tracking-[0.1em] text-muted-foreground"
            >
              {t("dash.pnl.variance")}
            </span>
            <span
              className="text-[0.6875rem] font-bold tabular-nums"
              style={{ color: delta < 0 ? "var(--pl-neg)" : "var(--pl-pos)" }}
            >
              {acct(delta)}
            </span>
          </span>
        )}
      </div>

      {/* ② BÜTÇE — plan önce: kullanıcının okuduğu şey gerçekleşenin
          plana göre nerede durduğu. */}
      {p.budget ? (
        <section
          className="border-l-[0.1875rem] px-3 py-2"
          style={{ borderLeftColor: colors.budgetPos }}
        >
          <TipHead
            color={colors.budgetPos}
            label={t("dash.pnl.tabBudget")}
            value={acct(p.budget.netPlUsd)}
            negative={p.budget.netPlUsd < 0}
            locale={locale}
          />
          <dl className="grid grid-cols-[1fr_auto] gap-x-3 gap-y-[0.1875rem] text-[0.6875rem]">
            <TipRow label={t("dash.pnl.budgetAmount")} value={acct(p.budget.budgetAmountUsd)} />
            <TipRow
              label={t("dash.pnl.qty")}
              value={`${formatNumber(p.budget.budgetQtyTons, 0)} t`}
            />
          </dl>
        </section>
      ) : (
        hasBudgetSeries && (
          /* Yılın bütçesi VAR ama bu ayın satırı yok — grafikteki
             kopukluğun açıklaması burada. Fark rozeti de basılmaz:
             olmayan bir şeye göre fark, fark değildir. */
          <div className="border-b border-[var(--plane-line)] bg-foreground/[0.03] px-3 py-2 text-[0.65625rem] text-foreground/[0.55]">
            {t("dash.pnl.noMonthBudget")}
          </div>
        )
      )}

      {/* ③ GERÇEKLEŞEN — bir düzlem altta, üstünde tam genişlikte çizgi */}
      {p.realized && (
        <section className="border-l-[0.1875rem] border-t border-t-[var(--plane-line)] bg-foreground/[0.03] px-3 py-2" style={{ borderLeftColor: colors.pos }}>
          {/* MANŞET = ÇUBUĞUN değeri. Net P&L varsa o çizilir, o yüzden
              manşet de o olmalı — balonun tepesindeki rakam çubukla
              ayrışsaydı okuyucu hangisine baktığını bilemezdi. Etiket de
              hangi ölçü olduğunu söyler. */}
          <TipHead
            color={colors.pos}
            label={
              p.usesNetPl
                ? `${t("dash.pnl.tabRealized")} · ${t("dash.pnl.realizedNetPl")}`
                : t("dash.pnl.tabRealized")
            }
            value={acct(p.realizedPl ?? p.realized.plUsd)}
            negative={(p.realizedPl ?? p.realized.plUsd) < 0}
            locale={locale}
          />
          <dl className="grid grid-cols-[1fr_auto] gap-x-3 gap-y-[0.1875rem] text-[0.6875rem]">
            <TipRow label={t("dash.pnl.revenue")} value={acct(p.realized.revenueUsd)} />
            <TipRow
              label={t("dash.pnl.qty")}
              value={`${formatNumber(p.realized.qtyTons, 0)} t`}
            />
            {/* Manşet Net P&L'e geçtiğinde Realized P&L manşetten düşer ve
                BURAYA iner — ölçü değişti diye bilgi kaybolmamalı. */}
            {p.usesNetPl && (
              <TipRow label={t("dash.pnl.pl")} value={acct(p.realized.plUsd)} />
            )}
            <TipRow label={t("dash.pnl.fixCost")} value={acct(p.realized.fixCostUsd)} />
            <TipRow label={t("dash.pnl.ebitda")} value={acct(p.realized.ebitdaUsd)} />
            {/* Net P&L yalnız 26-27 aktarımında var. Manşete çıktıysa burada
                tekrar edilmez; çıkmadıysa (ölçü taşınıyor ama çizilmiyorsa)
                yine en altta durur. */}
            {p.realized.netPlUsd !== null && !p.usesNetPl && (
              <TipRow label={t("dash.pnl.realizedNetPl")} value={acct(p.realized.netPlUsd)} />
            )}
          </dl>
        </section>
      )}
    </div>
  );
}

/** Blok kaşı: nişan + ad + o bloğun MANŞET rakamı. */
function TipHead({
  color,
  label,
  value,
  negative,
  locale,
}: {
  color: string;
  label: string;
  value: string;
  negative: boolean;
  locale: string;
}) {
  return (
    <div className="mb-1.5 flex items-center gap-2">
      <span aria-hidden className="h-2.5 w-2 shrink-0 rounded-[0.125rem]" style={{ background: color }} />
      <span
        lang={locale}
        className="text-[0.59375rem] font-bold uppercase tracking-[0.12em] text-muted-foreground"
      >
        {label}
      </span>
      <span
        className="ml-auto text-[0.75rem] font-bold tabular-nums"
        style={negative ? { color: "var(--pl-neg)" } : undefined}
      >
        {value}
      </span>
    </div>
  );
}

/** ⚠️ `grid-cols-[1fr_auto]`, `justify-between` DEĞİL: etiket genişlikleri
 *  farklı olduğu için `justify-between` her satırı bağımsız sağa yaslar ve
 *  rakamlar tırtıklı bir kenar yapar. Tek ızgara şablonu, iki blokta da
 *  aynı sağ kenar — gerçekleşen "Miktar" ile bütçe "Miktar" doğrudan
 *  karşılaştırılabilir. */
function TipRow({ label, value }: { label: string; value: string }) {
  return (
    <>
      <dt className="truncate text-muted-foreground">{label}</dt>
      <dd className="tabular-nums text-foreground/[0.78]">{value}</dd>
    </>
  );
}
