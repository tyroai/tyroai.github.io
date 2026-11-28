import * as React from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import Alert02Icon from "@hugeicons/core-free-icons/Alert02Icon";
import Cancel01Icon from "@hugeicons/core-free-icons/Cancel01Icon";
import BalanceScaleIcon from "@hugeicons/core-free-icons/BalanceScaleIcon";
import DollarCircleIcon from "@hugeicons/core-free-icons/DollarCircleIcon";
import TargetDollarIcon from "@hugeicons/core-free-icons/TargetDollarIcon";
import { GlassPanel } from "@/freight/components/glass/GlassPanel";
import { StatTile } from "@/freight/components/fixed-costs/StatTile";
import { KpiBar } from "@/freight/components/fixed-costs/KpiBar";
import { KpiGrid } from "@/freight/components/fixed-costs/KpiGrid";
import { PnlGroupTable } from "@/freight/components/fixed-costs/PnlGroupTable";
import type { GroupedColumn } from "@/freight/components/fixed-costs/groupedColumns";
import { AnimatedNumber } from "@/freight/components/dashboard/AnimatedNumber";
import {
  TONE_FORECAST,
  TONE_EXPENSE,
  TONE_PL,
  TONE_VELOCITY,
} from "@/freight/components/details/AccentIconBadge";
import type { PnlSummary } from "@/freight/lib/selectors/fixedCostsPnl";
import type { BudgetWindow } from "@/freight/lib/dataverse/budgetCosts";
import {
  formatAccountingCurrency,
  formatCompactCurrency,
  formatCurrency,
  formatNumber,
} from "@/freight/lib/format";
import { getNumberLocale } from "@/lib/numberLocale";
import { useLocale } from "@/hooks/useLocale";
import { cn } from "@/lib/utils";

/**
 * P&L sekmesi — BÜTÇE ile GERÇEKLEŞEN sabit giderin karşılaştırması.
 *
 * (E.M Bakış'taki Power BI "Aylık P&L Performansı" kartıyla ilgisi yoktur;
 * o ticaretin kâr-zararıdır, bu sabit giderin bütçe farkıdır.)
 *
 * Gerçekleşen taraf da YUVARLANMIŞ ay penceresinden çekilir — yarım ayın
 * gerçekleşeni tam ayın bütçesiyle kıyaslansaydı HER merkez "bütçenin
 * altında" görünürdü.
 */
/** Aşım süzgecini kaldıran hapın tarifi — şeritteki düğme ve boş durumdaki düğme AYNI. */
const CLEAR_PILL = cn(
  "inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1",
  "text-[0.65625rem] font-bold uppercase tracking-[0.06em]",
  "bg-[color-mix(in_oklab,var(--brand-via)_5%,var(--plane-0))] text-brand ring-1 ring-brand/55",
  "transition-colors hover:bg-[color-mix(in_oklab,var(--brand-via)_20%,var(--plane-0))] hover:ring-brand/70",
  "outline-none focus-visible:ring-2 focus-visible:ring-brand/40",
  "[@media(pointer:coarse)]:min-h-8",
);

export function PnlTab({
  summary,
  window: win,
  reduceMotion,
  error,
  onRetry,
  searchActive,
  overspentOnly,
  onClearOverspentOnly,
  onOpenInActual,
  onFilterByValue,
  kpiVisible,
  columns,
  onReorder,
}: {
  summary: PnlSummary;
  window: BudgetWindow;
  reduceMotion: boolean;
  error: string | null;
  onRetry: () => void;
  searchActive: boolean;
  /** `?over=1` ile gelindi mi — liste yalnız bütçesini aşan merkezleri taşıyor. */
  overspentOnly?: boolean;
  onClearOverspentOnly?: () => void;
  onOpenInActual?: (costCenter: string) => void;
  /** Hücrenin sağ tık menüsündeki "Bu değere göre filtrele". */
  onFilterByValue?: (field: string, value: string) => void;
  /** Masaüstündeki dört kart açık mı — tercih sayfada yaşar, üç sekmede ortak. */
  kpiVisible: boolean;
  /** Etiketten sonraki kolonlar, kullanıcının sırasıyla. */
  columns: readonly GroupedColumn[];
  onReorder: (fields: string[]) => void;
}) {
  const { t, locale } = useLocale();
  const { totals } = summary;

  const dateFmt = React.useMemo(
    () =>
      new Intl.DateTimeFormat(getNumberLocale(), {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [locale],
  );

  const centerCount = summary.centers.length;

  // İlk iki kart AYNI ÖLÇEĞİ paylaşır: yan yana duran iki çubuk, bütçe
  // ile gerçekleşeni tek bakışta kıyaslanan bir bullet grafiğine
  // çevirir. `useMemo` gerekmez — iki bölme.
  const kpiScale = Math.max(totals.periodBudgetUsd, totals.actualUsd);

  /* Dört KPI kartı TEK yerde tanımlanır: masaüstünde ızgarada,
     telefonda çekmecede AYNI elemanlar çizilir. Kopyalansaydı iki
     yüzey zamanla ayrışırdı. */
  const tiles = (
    <>
          <StatTile
            label={
              win.singleMonth ? t("fc.pnl.col.budgetMonth") : t("fc.pnl.stat.budget")
            }
            index={0}
            icon={TargetDollarIcon}
            tone={TONE_FORECAST}
            hint={t("fc.pnl.stat.budget.hint")}
            reduceMotion={reduceMotion}
            title={formatCurrency(totals.periodBudgetUsd)}
            meter={{
              fraction: kpiScale ? totals.periodBudgetUsd / kpiScale : 0,
              label: t("fc.kpi.meter.budget"),
            }}
            footer={
              totals.annualBudgetUsd ? (
                <>
                  {t("fc.budget.stat.annual.label")}{" "}
                  <span className="font-semibold tabular-nums text-foreground/[0.55]">
                    {formatCompactCurrency(totals.annualBudgetUsd)}
                  </span>
                </>
              ) : null
            }
          >
            <AnimatedNumber
              value={totals.periodBudgetUsd}
              proportional
              format={{
                style: "currency",
                currency: "USD",
                notation: "standard",
                maximumFractionDigits: 0,
              }}
            />
          </StatTile>

          <StatTile
            label={t("fc.pnl.stat.actual")}
            index={1}
            icon={DollarCircleIcon}
            tone={TONE_EXPENSE}
            hint={t("fc.pnl.stat.actual.hint")}
            reduceMotion={reduceMotion}
            title={formatCurrency(totals.actualUsd)}
            meter={{
              fraction: kpiScale ? totals.actualUsd / kpiScale : 0,
              label: t("fc.kpi.meter.actual"),
            }}
            footer={
              <>
                <span className="font-semibold tabular-nums text-foreground/[0.55]">
                  {formatNumber(summary.transactionCount)}
                </span>{" "}
                {t("fc.pnl.stat.actualNote.label")}
              </>
            }
          >
            <AnimatedNumber
              value={totals.actualUsd}
              proportional
              format={{
                style: "currency",
                currency: "USD",
                notation: "standard",
                maximumFractionDigits: 0,
              }}
            />
          </StatTile>

          <StatTile
            label={t("fc.pnl.stat.variance")}
            index={2}
            icon={BalanceScaleIcon}
            tone={TONE_PL}
            hint={t("fc.pnl.stat.variance.hint")}
            reduceMotion={reduceMotion}
            title={formatAccountingCurrency(totals.varianceUsd)}
            footer={
              totals.variancePct === null
                ? null
                : /* ⚠️ YÜZDE İŞARETİ METNİN İÇİNDE, burada DEĞİL. Çağıran
                     `%` ekleyince Türkçe "Bütçenin %79% kadarı" yazıyordu:
                     TR işareti ÖNE koyar (`%{v}`), EN arkaya (`{v}%`) ve
                     ikisi birden basılıyordu. Yer artık dilin kararı. */
                  t("fc.pnl.stat.variancePct").replace(
                    "{v}",
                    formatNumber(Math.round(totals.variancePct)),
                  )
            }
          >
            {/* Bu kartın SAYISI boyanır — kartın tamamı zaten "fark" demek
                ve işaretin yönü tek bakışta okunmalı. Tablodaki kuralın
                istisnası değil, aynısı: yalnız fark renklidir. */}
            <span
              className={cn(
                totals.varianceUsd < 0
                  ? "text-pl-neg"
                  : totals.varianceUsd > 0
                    ? "text-pl-pos"
                    : undefined,
              )}
            >
              {formatAccountingCurrency(totals.varianceUsd)}
            </span>
          </StatTile>

          <StatTile
            label={t("fc.pnl.stat.overspend")}
            index={3}
            icon={Alert02Icon}
            tone={TONE_VELOCITY}
            hint={t("fc.pnl.stat.overspend.hint")}
            reduceMotion={reduceMotion}
            title={`${formatNumber(summary.overspendCount)} / ${formatNumber(centerCount)}`}
            footer={
              summary.topOverspend
                ? t("fc.pnl.stat.topOverspend").replace("{name}", summary.topOverspend)
                : null
            }
          >
            <AnimatedNumber value={summary.overspendCount} preset="count" proportional />
            <span className="ml-1 text-[0.875rem] font-semibold text-foreground/[0.45]">
              / {formatNumber(centerCount)}
            </span>
          </StatTile>
    </>
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 max-md:flex-none">
      {/* Telefonda dört kart yerine tek çubuk; ızgara `md:` ve üstünde
          olduğu gibi. Manşet FARK: bu sekmenin okunma sebebi o. */}
      <KpiBar
        label={t("fc.pnl.stat.variance")}
        value={formatAccountingCurrency(totals.varianceUsd)}
        valueClass={
          totals.varianceUsd < 0 ? "text-pl-neg" : totals.varianceUsd > 0 ? "text-pl-pos" : undefined
        }
        moreCount={3}
      >
        {tiles}
      </KpiBar>

      {kpiVisible && <KpiGrid>{tiles}</KpiGrid>}

      <GlassPanel
        tone="default"
        // `rounded-b-none`: toplam bandı KARE köşeyle sayfanın dibine
        // yapışsın diye. Yuvarlak bir alt kenar, dikdörtgen bandı yayın
        // içinde kırpıp köşelerde açık şeritler bırakıyordu.
        // Telefonda panel SAYFAYLA birlikte uzar (`flex-none`) ve
        // kendi içinde kaydırmaz; kaydırma sayfanındır.
        // `max-md:overflow-visible` ŞART: `overflow-hidden` sticky'nin
        // kapsayıcısını değiştiriyor ve alt toplam şeridi telefonda
        // ekranın dibine yapışamıyordu (panel sayfadan uzun olduğu için
        // toplam ancak listenin sonuna inince görünüyordu).
        /* `@container/pnl`: ölçerin eşiği PANELİN genişliğine bakar, pencerenin
           değil — sohbet dock'u açılınca pencere aynı kalıp sayfanın alanı
           400-700px daralıyor ve viewport eşikleri yalan söylüyor. */
        className="fc-surface @container/pnl glass-2xl flex min-h-0 flex-1 flex-col overflow-hidden rounded-b-none max-md:flex-none max-md:overflow-visible"
      >
        {error ? (
          <div className="flex items-center gap-2 border-b border-foreground/[0.06] px-3.5 py-2 text-[0.75rem] text-destructive">
            <HugeiconsIcon icon={Alert02Icon} size={15} strokeWidth={2} className="shrink-0" />
            <span className="min-w-0 break-words">
              {t("fc.error")} {error}
            </span>
            <button
              type="button"
              onClick={onRetry}
              className="ml-auto h-7 shrink-0 rounded-full border border-destructive/30 px-3 text-[0.75rem] font-medium transition-colors hover:bg-destructive/10"
            >
              {t("fc.retry")}
            </button>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 border-b border-foreground/[0.06] px-3.5 py-2 text-[0.75rem] text-muted-foreground">
            <span>
              {t("fc.pnl.window")
                .replace("{from}", dateFmt.format(new Date(`${win.from}T00:00:00`)))
                .replace("{to}", dateFmt.format(new Date(`${win.to}T00:00:00`)))}
            </span>
            {/* Aramanın NEREDE aradığı yalnızca ARAMA AÇIKKEN yazılır: fiş
                metninde arayıp eşleşmeyen bir hareket gerçekleşen toplamdan
                düşerdi ve FARK sessizce yanlış çıkardı. Sürekli basmak
                telefonda bir satır daha yiyordu ve kural ancak arama
                yapılırken karar değiştiriyor. */}
            {searchActive && <span className="opacity-70">· {t("fc.pnl.searchNote")}</span>}
            {/* ⚠️ **SÜZÜLMÜŞ BİR LİSTE KENDİNİ SÖYLEMEK ZORUNDA.** Bu şerit
                rakamların yanındaki tek niteleme ve süzgeç ADRESTEN geliyor —
                kullanıcı onu kendisi yazmadı, yani arama kutusu gibi kendini
                göstermiyor. Yazmasaydık ekrandaki "toplam fark" bütün
                merkezlerin toplamı sanılırdı. */}
            {overspentOnly && <span className="opacity-70">· {t("fc.pnl.overspentOnly")}</span>}
            {summary.budgetMissing && (
              <span className="text-pl-neg">· {t("fc.pnl.budgetMissing")}</span>
            )}

            {/* ── SÜZGECİ TEMİZLE ─────────────────────────────────────────
                ⚠️ **EN SAĞDA** (`ml-auto`, istek üzerine). Şeridin solu OLGU
                (dönem, kapsam), sağı EYLEM; metnin arasına sıkışan bir düğme
                iki rolü karıştırıyordu. `flex-wrap` altında dar ekranda kendi
                satırına iner ve orada da sağa yaslı kalır.

                ── ⚠️ ZEMİN ÜÇ TURDA OTURDU, İKİSİ ÖLÇÜMLE DÜŞTÜ ──────────

                Sahada: *"gözükmüyor, belli olmuyor… arka planını daha güzel
                bir şey yap göz yormadan."* Denenenler ve GERÇEK PİKSELDEN
                ölçülen sonuçları (7 palet × 2 tema):

                  1. `--plane-0` (nötr düzlem) — şeridin kendi rengine çok
                     yakın, düğme fark edilmiyor. Bildirilen hâl.
                  2. `--brand-via` %10-14 yıkama — açık temada hem zemin hem
                     MÜREKKEP markanın koyu tonundan geliyor, yani yıkama
                     arttıkça metin kontrastı DÜŞÜYOR: varsayılan palette
                     4,87 → **4,06** (AA altı). Görünürlük kazanılırken
                     okunabilirlik kaybediliyordu.
                  3. `bg-brand-soft/70` (`KindBadge`in tarifi) — KOYU TEMADA
                     ÇÖKTÜ: **1,16-1,82**. Sebebi bu depoda yazılı —
                     `--brand-soft` yalnız altı palette `.dark` override'ı
                     taşıyor, kalanında AÇIK kalıyor ve üstündeki açık marka
                     mürekkebi okunmaz oluyor. Rozetin kart üstünde
                     çalışması bu şeritte çalışacağı anlamına gelmiyor.
                  4. **BUGÜNKÜ**: %5'lik yıkama + `ring-brand/55` + marka
                     mürekkebi. 14 ölçümün 13'ü AA üstü, en düşüğü 4,19.

                ⚠️ **RENGİ ZEMİN DEĞİL HALKA TAŞIR.** Açık temada zemini
                boyamanın bedeli doğrudan metin kontrastı; halkanın bedeli
                SIFIR. Bu yüzden yıkama ince, halka kalın.

                ⚠️ **DOLGU + BEYAZ METİN REDDEDİLDİ**: bu depoda ölçüldü, iki
                palette okunmuyor (Sunset 2,23 · Green Garden 4,38).

                ⚠️ **KALAN TEK İSTİSNA: Sunset Gradient AÇIK temada 4,19** —
                hapın değil `--brand-text` TOKEN'ının tavanı (düz beyazda bile
                4,31, CLAUDE.md'de yazılı) ve uygulamanın her marka mürekkebi
                aynı değeri kullanıyor.

                ⚠️ `uppercase` taşıyan her eleman `lang` almak ZORUNDA — CSS
                Türkçe'de noktasız I üretiyor. */}
            {overspentOnly && onClearOverspentOnly && (
              <button
                type="button"
                lang={locale}
                onClick={onClearOverspentOnly}
                className={cn("ml-auto", CLEAR_PILL)}
              >
                <HugeiconsIcon icon={Cancel01Icon} size={11} strokeWidth={2.6} aria-hidden />
                {t("fc.pnl.overspentOnly.clear")}
              </button>
            )}
          </div>
        )}
        {/* ⚠️ **AŞIM SÜZGECİ BOŞ DÖNERSE SÖYLER.** Uyarı bağlantısıyla gelen ve kapsamındaki
            merkezler bütçenin altında olan kişi "ne bütçe ne gerçekleşen var" okuyup veri
            gelmiyor sanıyordu (sahada bildirildi). Boş olan veri değil süzgeç; çıkış tek tık. */}
        {overspentOnly && !error && summary.centers.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 py-14 text-center">
            <p className="text-[0.8125rem] text-muted-foreground">{t("fc.pnl.overspentEmpty")}</p>
            {onClearOverspentOnly && (
              <button type="button" lang={locale} onClick={onClearOverspentOnly} className={CLEAR_PILL}>
                {t("fc.pnl.overspentEmpty.showAll")}
              </button>
            )}
          </div>
        ) : (
          <PnlGroupTable
            summary={summary}
            singleMonth={win.singleMonth}
            searchActive={searchActive}
            emptyText={t("fc.pnl.empty")}
            onOpenInActual={onOpenInActual}
            onFilterByValue={onFilterByValue}
            columns={columns}
            onReorder={onReorder}
          />
        )}
      </GlassPanel>
    </div>
  );
}
