import { useMemo } from "react";
import TableIcon from "@hugeicons/core-free-icons/TableIcon";
import { BentoTile } from "./BentoTile";
import { RealizedPLDetailSheet } from "./RealizedPLDetailSheet";
import { RealizedPLTable } from "./RealizedPLTable";
import { TONE_PL } from "@/freight/components/details/AccentIconBadge";
import { useEmBiMonthDetail, useEmBiRealized, type EmBiErrorKind } from "@/freight/hooks/useEmBiRealized";
import { buildEmBiTable } from "@/freight/lib/selectors/emBiRealizedTable";
import { formatDate } from "@/freight/lib/format";
import { useAccess } from "@/hooks/useAccess";
import { useLocale } from "@/hooks/useLocale";

const ERROR_KEY: Record<EmBiErrorKind, string> = {
  "not-configured": "dash.rplBi.notConfigured",
  forbidden: "dash.rplBi.forbidden",
  session: "dash.rplBi.session",
  network: "dash.rplBi.network",
  upstream: "dash.rplBi.upstream",
};

/**
 * Canlı K&Z tablosunun Power BI (Fabric) sürümü: aynı kolonlar, BI'ın kendi ölçüleri. Yalnız tam
 * yönetici görür; veri ara servisten (`emBiRealized`), tarayıcı Fabric'e gitmez. Aya basınca canlı
 * tablonun ay dökümüyle aynı panel açılır, projeler Power BI'dan (`emBiMonthDetail`).
 */
export function EmBiRealizedCard({ fyStartYear, fyLabel }: { fyStartYear: number; fyLabel: string }) {
  const { isAdmin } = useAccess();
  const { t } = useLocale();
  const { data, error, isLoading, reload } = useEmBiRealized(fyStartYear, isAdmin);
  const table = useMemo(() => (data ? buildEmBiTable(data, t("dash.rpl.total")) : null), [data, t]);
  const month = useEmBiMonthDetail(isAdmin);

  if (!isAdmin) return null;
  const title = t("dash.rplBi.title");

  if (table && data) {
    const asOf = data.etlDate ? t("dash.rplBi.asOf").replace("{date}", formatDate(data.etlDate)) : null;
    return (
      <>
        <RealizedPLTable
          data={table}
          hasRealizedCoverage
          hideRefresh
          fyLabel={fyLabel}
          title={title}
          subtitle={[fyLabel, t("dash.rplBi.subtitle"), asOf].filter(Boolean).join(" · ")}
          onSelectMonth={month.open}
        />
        <RealizedPLDetailSheet
          open={month.row !== null}
          onOpenChange={(o) => !o && month.close()}
          detail={month.detail}
          monthLabel={month.row?.monthLabel}
          source="Power BI"
          notice={
            month.isLoading ? (
              <p className="text-[0.8125rem] text-muted-foreground" aria-live="polite">{t("dash.rplBi.detailLoading")}</p>
            ) : month.error ? (
              <div className="flex items-center gap-3 text-[0.8125rem] text-muted-foreground">
                <p role="alert">{t(ERROR_KEY[month.error])}</p>
                {month.error !== "forbidden" && month.error !== "not-configured" && (
                  <button
                    type="button"
                    onClick={month.retry}
                    className="rounded-md border border-border px-3 py-1.5 text-[0.75rem] font-medium text-foreground hover:bg-muted [@media(pointer:coarse)]:min-h-9"
                  >
                    {t("errors.retry")}
                  </button>
                )}
              </div>
            ) : undefined
          }
        />
      </>
    );
  }

  return (
    <BentoTile title={title} subtitle={`${fyLabel} · ${t("dash.rplBi.subtitle")}`} icon={TableIcon} iconTone={TONE_PL} interactive={false}>
      <div className="flex min-h-[6rem] flex-col items-center justify-center gap-2 text-center text-[0.75rem] text-muted-foreground">
        {isLoading || !error ? (
          <p aria-live="polite">{t("dash.rplBi.loading")}</p>
        ) : (
          <>
            <p role="alert">{t(ERROR_KEY[error])}</p>
            {error !== "forbidden" && error !== "not-configured" && (
              <button
                type="button"
                onClick={reload}
                className="rounded-md border border-border px-3 py-1.5 text-[0.75rem] font-medium text-foreground hover:bg-muted [@media(pointer:coarse)]:min-h-9"
              >
                {t("errors.retry")}
              </button>
            )}
          </>
        )}
      </div>
    </BentoTile>
  );
}
