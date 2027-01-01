import { useMemo, type CSSProperties } from "react";
import Invoice03Icon from "@hugeicons/core-free-icons/Invoice03Icon";
import type { EmOverviewModel } from "@/freight/hooks/useEmOverview";
import { EmBiSegmentPicker } from "@/freight/components/dashboard/EmBiSegmentPicker";
import { useEmBiMonthDetail, useEmBiRealized, useEmBiSegmentFilter, type EmBiErrorKind } from "@/freight/hooks/useEmBiRealized";
import { buildEmBiTable, emBiSegments } from "@/freight/lib/selectors/emBiRealizedTable";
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
  const fy = vm.selectedFy?.startYear ?? 0;
  const { data, error, isLoading, reload } = useEmBiRealized(fy, enabled);
  const [segments, setSegments] = useEmBiSegmentFilter(fy);
  const segmentOptions = useMemo(() => emBiSegments(data), [data]);
  const table = useMemo(
    () => (data ? buildEmBiTable(data, t("dash.rpl.total"), undefined, segments) : null),
    [data, t, segments],
  );
  const month = useEmBiMonthDetail(enabled, segments);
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
        <PnlTable
          vm={vm}
          usd={usd}
          i={i}
          source={{
            data: table,
            title,
            subtitle,
            onOpen: month.open,
            headerExtra: (
              <EmBiSegmentPicker
                options={segmentOptions}
                selected={segments}
                onChange={setSegments}
                className="w-[13rem] max-w-[45%] shrink-0"
              />
            ),
          }}
        />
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
