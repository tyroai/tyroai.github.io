import * as React from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import Calendar03Icon from "@hugeicons/core-free-icons/Calendar03Icon";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { ScrollArea } from "@/components/ui/scroll-area";
import { AccentIconBadge, TONE_FORECAST } from "@/freight/components/details/AccentIconBadge";
import { useLocale } from "@/hooks/useLocale";
import { formatNumber } from "@/freight/lib/format";
import {
  groupMonthDetailBySegment,
  type RealizedPLMonthDetail,
} from "@/freight/lib/selectors/realizedPLTable";
import {
  PLProjectSections,
  SummaryStat,
  sumRows,
  usd,
  plColor,
  EST,
  NEUTRAL,
} from "@/freight/components/dashboard/PLProjectSections";

/* Section tones. Projected rides the brand palette (its `grad` is the
 * brand-stop gradient, so the header strip carries the app's identity in
 * whichever palette is active); realized stays green so the two sections
 * remain mutually distinguishable in every palette. `solid` is the readable
 * text/chip accent. The realized ramp mixes toward white/black rather than
 * toward theme tokens so its deep end stays deep in dark mode too, keeping
 * the header's white text legible. */

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  detail: RealizedPLMonthDetail | null;
  /** Power BI sürümü: döküm gelene kadar başlıktaki ay adı. */
  monthLabel?: string;
  /** Doluyken (yükleniyor, hata) özet şeridi ve içerik yerine bu yazılır. */
  notice?: React.ReactNode;
  /** Alt başlığa eklenen kaynak ("Power BI"). */
  source?: string;
}

/**
 * Ayın SEGMENT kırılımı — proje bölümlerinin ÜSTÜNDE.
 *
 * 2026-09-22'de eklendi: aylık P&L tablosunun birincil kaynağı Power BI
 * aktarımından canlı ERP'ye geçti (`USE_POWERBI_TABLE`) ve aktarımın detay
 * panelindeki hazır segment matrisi ulaşılamaz oldu. Kırılım aynı ayın
 * PROJE satırlarından türetiliyor, yani ikinci bir kaynak açılmıyor —
 * segmentlerin toplamı ayın satırını TUTAR.
 *
 * ⚠️ BÜTÇE KOLONU YOK ve bu bilinçli: proje satırındaki `budgetUsd` ayın
 * TAMAMININ bütçesini her projede tekrar ediyor, Σ almak onu proje
 * sayısıyla çarpardı (bkz. `groupMonthDetailBySegment`). Bütçe ayın
 * rakamıdır ve yukarıdaki özet şeridinde bir kez yazılıyor.
 *
 * ⚠️ Yeni hue YOK: tahmini `EST.solid`, gerçekleşen `plColor()` — özet
 * şeridinin ve proje kartlarının kullandığı mürekkeplerin aynısı.
 */
function SegmentBreakdown({ detail }: { detail: RealizedPLMonthDetail }) {
  const { t, locale } = useLocale();
  const rows = React.useMemo(() => groupMonthDetailBySegment(detail), [detail]);
  if (rows.length === 0) return null;

  return (
    <section className="rounded-2xl overflow-hidden border">
      <header
        className="flex items-center justify-between gap-3 px-3.5 py-2 bg-foreground/[0.03]"
        lang={locale}
      >
        <span className="text-[0.6875rem] font-bold uppercase tracking-wider text-muted-foreground">
          {t("dash.rpl.segments")}
        </span>
        <span className="text-[0.625rem] font-semibold tabular-nums text-muted-foreground">
          {rows.length}
        </span>
      </header>
      {/* Dar alanda yatay kaydırma: ad + iki sayısal kolon telefonda
          sığmıyor ve rakamı kırpmak okunamaz yapardı. */}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[24rem] text-[0.71875rem]">
          <thead>
            <tr className="text-[0.59375rem] uppercase tracking-wider text-muted-foreground/80">
              <th className="text-left font-semibold px-3.5 py-1.5" lang={locale}>
                {t("dash.rpl.segment")}
              </th>
              <th className="text-right font-semibold px-3.5 py-1.5" lang={locale}>
                {t("dash.rpl.projPL")}
              </th>
              <th className="text-right font-semibold px-3.5 py-1.5" lang={locale}>
                {t("dash.rpl.realPL")}
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.segment || "__none__"} className="border-t border-border/40">
                <td className="px-3.5 py-2 min-w-0">
                  <span className="font-semibold text-foreground/90">
                    {r.segment || t("dash.rpl.noSegment")}
                  </span>
                  <span className="ml-2 text-[0.59375rem] font-semibold tabular-nums text-muted-foreground">
                    {r.projectCount}
                  </span>
                </td>
                <td
                  className="px-3.5 py-2 text-right font-bold tabular-nums whitespace-nowrap"
                  style={{ color: EST.solid }}
                >
                  {usd(r.projPLUsd)}
                </td>
                <td
                  className="px-3.5 py-2 text-right font-bold tabular-nums whitespace-nowrap"
                  style={{ color: plColor(r.realPLUsd) }}
                >
                  {usd(r.realPLUsd)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}


/**
 * Month drill-down for the realized-vs-projected table. Follows the
 * Gider Karşılaştırması panel's dialect: a colour-coded summary strip up
 * top, then two banded sections (Tahmini = brand accent, Gerçekleşen = green)
 * listing each project as a readable two-line card — not a cramped
 * table. Rows deep-link to the Vessel Projects page.
 */
export function RealizedPLDetailSheet({ open, onOpenChange, detail, monthLabel, notice, source }: Props) {
  const { t } = useLocale();

  const projTotals = sumRows(detail?.projected ?? []);
  const realTotals = sumRows(detail?.realized ?? []);
  const budget = detail?.monthBudgetUsd ?? 0;
  const plToBudget = budget !== 0 ? (realTotals.pl / budget) * 100 : null;


  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        onClick={(e) => e.stopPropagation()}
        /* Ekranla ölçeklenir, üstten sınırlanır: dizüstünde sayfayı
           tamamen kapatmaz, geniş ekranda satırlar okunaklı genişlikte
           kalır. Sabit 760px yerine bu — 1440px'te 1040, 1180px'te ~1086
           yerine 1040, 1100px'te ~1012. `sm` altında zaten tam ekran. */
        className="w-full sm:w-[92vw] sm:max-w-[65rem] p-0 flex flex-col gap-0"
      >
        <SheetHeader className="px-5 pt-5 pb-4 border-b border-border/40 text-left space-y-0">
          <div className="flex items-start gap-3">
            <AccentIconBadge size="sm" tone={TONE_FORECAST}>
              <HugeiconsIcon icon={Calendar03Icon} size={16} strokeWidth={2} />
            </AccentIconBadge>
            <div className="min-w-0 flex-1">
              <SheetTitle className="text-[0.9375rem] font-semibold leading-snug tracking-tight">
                {detail ? detail.monthLabel : (monthLabel ?? "")} · {t("dash.rpl.detailTitle")}
              </SheetTitle>
              <SheetDescription className="text-[0.71875rem] leading-snug mt-0.5">
                {[
                  detail && !notice
                    ? t("dash.rpl.detailSub").replace(
                        "{count}",
                        String(detail.projected.length)
                      )
                    : null,
                  source,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </SheetDescription>
            </div>
          </div>
          {/* Summary strip — month headline figures, colour-coded */}
          {!notice && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-4">
            <SummaryStat label={t("dash.rpl.budget")} value={usd(budget)} color={NEUTRAL} />
            <SummaryStat label={t("dash.rpl.projPL")} value={usd(projTotals.pl)} color={EST.solid} />
            <SummaryStat label={t("dash.rpl.realPL")} value={usd(realTotals.pl)} color={plColor(realTotals.pl)} />
            <SummaryStat
              label={t("dash.rpl.plToBudget")}
              value={plToBudget == null ? "—" : `${formatNumber(plToBudget, 1)}%`}
              color={plToBudget == null ? NEUTRAL : plColor(realTotals.pl)}
            />
          </div>
          )}
        </SheetHeader>

        <ScrollArea className="flex-1 min-h-0">
          <div className="px-5 py-4 space-y-4 pb-8">
            {notice}
            {detail && !notice && (
              <>
                <SegmentBreakdown detail={detail} />
                <PLProjectSections
                  projected={detail.projected}
                  realized={detail.realized}
                  onNavigate={() => onOpenChange(false)}
                />
              </>
            )}
          </div>
        </ScrollArea>
      </SheetContent>
    </Sheet>
  );
}
