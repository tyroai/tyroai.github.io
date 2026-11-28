import { useMemo, type CSSProperties } from "react";
import Invoice03Icon from "@hugeicons/core-free-icons/Invoice03Icon";
import type { EmOverviewModel } from "@/freight/hooks/useEmOverview";
import { useEmBiMonthDetail, useEmBiRealized, type EmBiErrorKind } from "@/freight/hooks/useEmBiRealized";
import { buildEmBiTable } from "@/freight/lib/selectors/emBiRealizedTable";
import { formatDate } from "@/freight/lib/format";
import { useAccess } from "@/hooks/useAccess";
import { useSurface } from "@/nonagro/surface";
import { MonthSheet } from "./MonthSheet";
import { Icon } from "./parts";
import { PnlTable } from "./PnlTable";
import { useEoLocale as useLocale } from "./strings";

const ERROR_KEY: Record<EmBiErrorKind, string> = {
  "not-configured": "dash.rplBi.notConfigured",
  forbidden: "dash.rplBi.forbidden",
  session: "dash.rplBi.session",
  network: "dash.rplBi.network",
  upstream: "dash.rplBi.upstream",
};

/**
 * Canlı K&Z tablosunun Power BI (Fabric) sürümü, yeni tasarımda tablonun altında. Yalnız Trade
 * yüzeyinde (kapsam TRD-FTB; tyroEnergy'de çizilmez) ve yalnız tam yöneticide. Kendi sarmalayıcısını
 * çizer ki görünmediğinde ızgarada boş satır kalmasın. Aya basınca canlı tablonun ay dökümüyle aynı
 * panel açılır, projeler Power BI'dan (`emBiMonthDetail`).
 */
export function BiPnlTable({ vm, usd, i, className, style }: {
  vm: EmOverviewModel;
  usd: (v: number) => string;
  i: number;
  className?: string;
  style?: CSSProperties;
}) {
  const { t } = useLocale();
  const { isAdmin } = useAccess();
  const enabled = useSurface() === "trade" && isAdmin;
  const { data, error, isLoading, reload } = useEmBiRealized(vm.selectedFy?.startYear ?? 0, enabled);
  const table = useMemo(() => (data ? buildEmBiTable(data, t("dash.rpl.total")) : null), [data, t]);
  const month = useEmBiMonthDetail(enabled);
  if (!enabled) return null;

  const title = t("dash.rplBi.title");
  const subtitle = [
    vm.fyShortLabel,
    t("dash.rplBi.subtitle"),
    data?.etlDate ? t("dash.rplBi.asOf", { date: formatDate(data.etlDate) }) : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className={className} style={style}>
      {table ? (
        <PnlTable vm={vm} usd={usd} i={i} source={{ data: table, title, subtitle, onOpen: month.open }} />
      ) : (
        <div className="eo-card eo-tile eo-rise" style={{ ["--i" as string]: i }}>
          <div className="eo-row eo-tile-head" style={{ marginBottom: "0.75rem" }}>
            <Icon icon={Invoice03Icon} />
            <div className="eo-sp">
              <div className="eo-eyebrow" role="heading" aria-level={3}>{title}</div>
              <div className="eo-sub">{subtitle}</div>
            </div>
          </div>
          {isLoading || !error ? (
            <p className="eo-muted" aria-live="polite">{t("dash.rplBi.loading")}</p>
          ) : (
            <div className="eo-row" style={{ gap: "0.75rem" }}>
              <p className="eo-muted" role="alert">{t(ERROR_KEY[error])}</p>
              {error !== "forbidden" && error !== "not-configured" && (
                <button type="button" className="eo-ghost" onClick={reload}>{t("errors.retry")}</button>
              )}
            </div>
          )}
        </div>
      )}
      <MonthSheet
        vm={vm}
        usd={usd}
        override={{
          open: month.row !== null,
          monthLabel: month.row?.monthLabel ?? "",
          detail: month.detail,
          onClose: month.close,
          source: "Power BI",
          notice: month.isLoading ? (
            <p className="eo-muted" aria-live="polite">{t("dash.rplBi.detailLoading")}</p>
          ) : month.error ? (
            <div className="eo-row" style={{ gap: "0.75rem" }}>
              <p className="eo-muted" role="alert">{t(ERROR_KEY[month.error])}</p>
              {month.error !== "forbidden" && month.error !== "not-configured" && (
                <button type="button" className="eo-ghost" onClick={month.retry}>{t("errors.retry")}</button>
              )}
            </div>
          ) : undefined,
        }}
      />
    </div>
  );
}
