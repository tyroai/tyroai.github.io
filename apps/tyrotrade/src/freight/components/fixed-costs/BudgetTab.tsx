import * as React from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import Alert02Icon from "@hugeicons/core-free-icons/Alert02Icon";
import Calendar03Icon from "@hugeicons/core-free-icons/Calendar03Icon";
import ReceiptTextIcon from "@hugeicons/core-free-icons/ReceiptTextIcon";
import Target02Icon from "@hugeicons/core-free-icons/Target02Icon";
import TargetDollarIcon from "@hugeicons/core-free-icons/TargetDollarIcon";
import { GlassPanel } from "@/freight/components/glass/GlassPanel";
import { StatTile } from "@/freight/components/fixed-costs/StatTile";
import { KpiBar } from "@/freight/components/fixed-costs/KpiBar";
import { KpiGrid } from "@/freight/components/fixed-costs/KpiGrid";
import { BudgetGroupTable } from "@/freight/components/fixed-costs/BudgetGroupTable";
import { variantKey, type FcLabelVariant } from "@/freight/components/fixed-costs/plannedLabels";
import type { GroupedColumn } from "@/freight/components/fixed-costs/groupedColumns";
import type { BudgetTree } from "@/freight/lib/selectors/budgetGroups";
import { AnimatedNumber } from "@/freight/components/dashboard/AnimatedNumber";
import {
  TONE_FORECAST,
  TONE_SEA,
  TONE_CARGO,
  TONE_VELOCITY,
} from "@/freight/components/details/AccentIconBadge";
import { REPORT_COST_CENTERS } from "@/freight/lib/dataverse/fixedCosts";
import type { BudgetWindow } from "@/freight/lib/dataverse/budgetCosts";
import { formatCompactCurrency, formatCurrency, formatNumber } from "@/freight/lib/format";
import { getNumberLocale } from "@/lib/numberLocale";
import { useLocale } from "@/hooks/useLocale";

/**
 * Bütçe sekmesi — Gerçekleşen'in AYNASI: aynı düzen, aynı ritim, farklı
 * kaynak. Kullanıcı sekme değiştirince yeni bir sayfa öğrenmemeli.
 *
 * Üstteki tarih filtresi GÜN bazlıdır, bütçe ise AY bazında planlanır;
 * pencere aya yuvarlanır ve yuvarlanmış hâli bir şeritle SÖYLENİR. Yazmasak
 * 15–20 Temmuz seçen kullanıcı tam ayın bütçesini görür ve bunu bilmez.
 */
export function BudgetTab({
  tree,
  stats,
  centerTotal = REPORT_COST_CENTERS.size,
  window: win,
  highlight,
  reduceMotion,
  error,
  onRetry,
  searchQuery,
  onClearSearch,
  onPickLastMonth,
  onFilterByValue,
  kpiVisible,
  columns,
  onReorder,
  variant = "budget",
}: {
  tree: BudgetTree;
  stats: BudgetStats;
  /**
   * "kaç merkezden kaçı" oranının BÖLENİ.
   *
   * Varsayılan raporun tüm kapsamı (36 merkez), ama maliyet merkezi bazında
   * kısıtlı bir kullanıcıda sayfa kendi kapsamının boyutunu geçirir: tek
   * merkeze yetkili biri "1 / 36" okusaydı raporu eksik sanardı, oysa
   * gördüğü şey kapsamının tamamı.
   */
  centerTotal?: number;
  window: BudgetWindow;
  highlight: string[];
  reduceMotion: boolean;
  error: string | null;
  onRetry: () => void;
  searchQuery?: string;
  onClearSearch?: () => void;
  onPickLastMonth?: () => void;
  /** Hücrenin sağ tık menüsündeki "Bu değere göre filtrele". */
  onFilterByValue?: (field: string, value: string) => void;
  /** Masaüstündeki dört kart açık mı — tercih sayfada yaşar, üç sekmede ortak. */
  kpiVisible: boolean;
  /** Etiketten sonraki kolonlar, kullanıcının sırasıyla. */
  columns: readonly GroupedColumn[];
  onReorder: (fields: string[]) => void;
  /**
   * Hangi sekme çiziyor. Bileşen İKİ sekmede birden kullanılıyor (Bütçe ve
   * Planlanan) ve tutar manşetinin adı ikisinde AYNI olamaz: Planlanan'da
   * "Dönem bütçesi" yazmak, bütçe olmayan bir tutarı bütçe diye okutur.
   * Yalnız o manşet değişir — düzen, ritim ve geri kalan etiketler ortak.
   */
  variant?: FcLabelVariant;
}) {
  const { t, locale } = useLocale();
  /** Bu sekmenin sözlüğünden çeviren `t` — bkz. plannedLabels.ts. */
  const tv = React.useCallback(
    (key: string) => t(variantKey(variant, key)),
    [t, variant],
  );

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

  /* Dört KPI kartı TEK yerde: masaüstünde ızgarada, telefonda
     çekmecede AYNI elemanlar. */
  const tiles = (
    <>
          <StatTile
            label={tv("fc.budget.stat.total")}
            index={0}
            icon={TargetDollarIcon}
            tone={TONE_FORECAST}
            hint={tv("fc.budget.stat.total.hint")}
            reduceMotion={reduceMotion}
            title={formatCurrency(stats.total)}
            meter={
              stats.annual
                ? { fraction: stats.total / stats.annual, label: tv("fc.kpi.meter.annualShare") }
                : undefined
            }
            footer={
              stats.annual ? (
                <>
                  {tv("fc.budget.stat.annual.label")}{" "}
                  <span className="font-semibold tabular-nums text-foreground/[0.55]">
                    {formatCompactCurrency(stats.annual)}
                  </span>
                </>
              ) : null
            }
          >
            <AnimatedNumber
              value={stats.total}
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
            label={tv("fc.budget.stat.rows")}
            index={1}
            icon={ReceiptTextIcon}
            tone={TONE_SEA}
            hint={tv("fc.budget.stat.rows.hint")}
            reduceMotion={reduceMotion}
            title={formatNumber(tree.rowCount)}
            footer={
              stats.categories ? (
                <>
                  <span className="font-semibold tabular-nums text-foreground/[0.55]">
                    {formatNumber(stats.categories)}
                  </span>{" "}
                  {t("fc.budget.stat.categories.label")}
                </>
              ) : null
            }
          >
            <AnimatedNumber value={tree.rowCount} preset="count" proportional />
          </StatTile>

          <StatTile
            label={t("fc.budget.stat.centers")}
            index={2}
            icon={Target02Icon}
            tone={TONE_CARGO}
            hint={tv("fc.budget.stat.centers.hint").replace(
              "{n}",
              String(centerTotal),
            )}
            reduceMotion={reduceMotion}
            title={`${formatNumber(stats.centers)} / ${centerTotal}`}
            meter={{
              fraction: centerTotal ? stats.centers / centerTotal : 0,
              label: t("fc.kpi.meter.centers"),
            }}
            footer={
              stats.topCenter
                ? t("fc.budget.stat.topBudget").replace("{name}", stats.topCenter)
                : null
            }
          >
            <AnimatedNumber value={stats.centers} preset="count" proportional />
            <span className="ml-1 text-[0.875rem] font-semibold text-foreground/[0.45]">
              / {centerTotal}
            </span>
          </StatTile>

          <StatTile
            label={t("fc.budget.stat.months")}
            index={3}
            icon={Calendar03Icon}
            tone={TONE_VELOCITY}
            hint={t("fc.budget.stat.months.hint")}
            reduceMotion={reduceMotion}
            title={formatNumber(stats.months)}
            footer={
              stats.months ? (
                <>
                  {t("fc.budget.stat.perMonth.label")}{" "}
                  <span className="font-semibold tabular-nums text-foreground/[0.55]">
                    {formatCompactCurrency(stats.total / stats.months)}
                  </span>
                </>
              ) : null
            }
          >
            <AnimatedNumber value={stats.months} preset="count" proportional />
          </StatTile>
    </>
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 max-md:flex-none">
      {/* Telefonda dört kart yerine tek çubuk; manşet DÖNEM TOPLAMI
          (Bütçe'de "Dönem bütçesi", Planlanan'da "Planlanan"). */}
      <KpiBar
        label={tv("fc.budget.stat.total")}
        value={formatCurrency(stats.total)}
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
        className="fc-surface @container/budget glass-2xl flex min-h-0 flex-1 flex-col overflow-hidden rounded-b-none max-md:flex-none max-md:overflow-visible"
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
          <div className="border-b border-foreground/[0.06] px-3.5 py-2 text-[0.75rem] text-muted-foreground">
            {/* Yuvarlanmış pencere KULLANICIYA yazılır. */}
            {tv("fc.budget.snapped")
              .replace("{from}", dateFmt.format(new Date(`${win.from}T00:00:00`)))
              .replace("{to}", dateFmt.format(new Date(`${win.to}T00:00:00`)))}
          </div>
        )}
        <BudgetGroupTable
          tree={tree}
          variant={variant}
          singleMonth={win.singleMonth}
          highlight={highlight}
          emptyText={tv("fc.budget.empty")}
          onPickLastMonth={onPickLastMonth}
          onFilterByValue={onFilterByValue}
          columns={columns}
          onReorder={onReorder}
          searchQuery={searchQuery}
          onClearSearch={onClearSearch}
        />
      </GlassPanel>
    </div>
  );
}

export interface BudgetStats {
  total: number;
  /** Tekilleştirilmiş yıllık bütçe — Σ DEĞİL. */
  annual: number;
  centers: number;
  categories: number;
  months: number;
  topCenter: string;
}
