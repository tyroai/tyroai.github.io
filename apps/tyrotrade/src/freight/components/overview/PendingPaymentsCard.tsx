import * as React from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight } from "@/freight/icons";
import Invoice03Icon from "@hugeicons/core-free-icons/Invoice03Icon";
import { GlassPanel } from "@/freight/components/glass/GlassPanel";
import { OverviewCardHeader } from "@/freight/components/overview/OverviewCardHeader";
import {
  OverviewScrollHint,
  OverviewScrollbar,
  useScrollHint,
} from "@/freight/components/overview/OverviewScrollHint";
import { useLocale } from "@/hooks/useLocale";
import { type PendingPayments } from "@/freight/lib/selectors/overview";
import { pendingOutstandingTotal } from "@/freight/lib/selectors/pendingTotal";
import { formatCompactCurrency, formatCurrency } from "@/freight/lib/format";
import { formatDocDate } from "@/freight/lib/paymentStatus";
import { vesselRoute } from "@/freight/routes";
import type { ComponentProps } from "react";
import { useEmCard } from "@/freight/hooks/useEmCard";
import { LockedCard } from "@/freight/components/overview/LockedCard";

function PendingPaymentsCardInner({
  pending,
  open,
  onToggle,
}: {
  pending: PendingPayments;
  open: boolean;
  onToggle: () => void;
}) {
  const { t } = useLocale();
  const hasBalances = React.useMemo(
    () => pending.rows.some((r) => r.balance != null),
    [pending.rows],
  );
  const outstandingTotal = React.useMemo(() => pendingOutstandingTotal(pending), [pending]);
  const { scrollRef, moreBelow, thumb, onScroll, scrollDown } = useScrollHint(
    pending.rows.length,
    open
  );

  return (
    <GlassPanel
      tone="default"
      className={`rounded-2xl flex flex-col overflow-hidden ${
        open ? "xl:flex-1 xl:min-h-0" : "shrink-0"
      }`}
    >
      {
}
      <OverviewCardHeader
        icon={Invoice03Icon}
        title={t("ov.pending.title")}
        subtitle={t("ov.pending.subtitle")}
        headline={
          pending.count === 0
            ? null
            : hasBalances
              ? formatCompactCurrency(outstandingTotal, "USD")
              : String(pending.count)
        }
        headlineTitle={
          hasBalances
            ? formatCurrency(outstandingTotal, "USD", {
                maximumFractionDigits: 2,
              })
            : undefined
        }
        open={open}
        onToggle={onToggle}
      />

      {!open ? null : pending.count === 0 ? (
        <div className="flex-1 grid place-items-center px-4 pb-6 pt-2">
          <p className="text-[0.78125rem] text-muted-foreground text-center">
            {t("ov.pending.empty")}
          </p>
        </div>
      ) : (
        <>
          {
}
          {
}
          <div className="ml-4 mr-[3.125rem] flex items-end justify-between gap-3 pb-3">
            <div className="min-w-0">
              <div className="text-[0.5625rem] font-semibold uppercase tracking-[0.08em] text-muted-foreground/70">
                {hasBalances ? t("ov.pending.outstanding") : t("ov.common.voyage")}
              </div>
              <div
                className="mt-1 text-[1.625rem] font-bold tabular-nums leading-none text-foreground"
                title={
                  hasBalances
                    ? formatCurrency(outstandingTotal, "USD", { maximumFractionDigits: 2 })
                    : undefined
                }
              >
                {hasBalances
                  ? formatCompactCurrency(outstandingTotal, "USD")
                  : pending.count}
              </div>
            </div>
            {hasBalances && (
              <div className="shrink-0 text-right">
                <div className="text-[0.9375rem] font-semibold tabular-nums leading-none text-foreground/75">
                  {pending.count}
                </div>
                <div className="mt-1 text-[0.625rem] leading-none text-muted-foreground">
                  {t("ov.common.voyage")}
                </div>
              </div>
            )}
          </div>

          {
}
          <div className="relative flex-1 min-h-0">
            <div
              ref={scrollRef}
              onScroll={onScroll}
              className="no-scrollbar h-full max-h-[52vh] xl:max-h-none py-1.5 pl-2 pr-5 overflow-y-auto overscroll-contain"
            >
              {pending.rows.map((r) => (
                <Link
                  key={r.projectNo}
                  to={vesselRoute(r.projectNo)}
                  state={{ focusProjectNo: r.projectNo }}
                  className="group flex min-w-0 items-center gap-2.5 rounded-lg px-2 py-2 transition-colors hover:bg-foreground/[0.045]"
                  title={`${r.projectNo} ${t("ov.pending.openInProjects")}`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[0.78125rem] font-medium text-foreground/90">
                      {
}
                      {r.label || (
                        <span className="font-normal text-muted-foreground">
                          <span aria-hidden>—</span>
                          <span className="sr-only">{t("ov.common.noVessel")}</span>
                        </span>
                      )}
                    </div>
                    <div className="truncate text-[0.65625rem] text-muted-foreground">
                      {r.projectNo}
                    </div>
                  </div>
                  {
}
                  <span className="shrink-0 text-right">
                    {r.balance != null ? (
                      <span
                        className="block text-[0.78125rem] font-bold tabular-nums text-foreground"
                        title={formatCurrency(r.balance, "USD", { maximumFractionDigits: 2 })}
                      >
                        {formatCompactCurrency(r.balance, "USD")}
                      </span>
                    ) : (
                      <span className="block text-[0.78125rem] text-muted-foreground/60">—</span>
                    )}
                    {
}
                    {r.docDays != null && (
                      <span
                        className={`mt-0.5 block text-[0.65625rem] tabular-nums leading-none ${
                          r.docDays > 30 ? "text-warning" : "text-muted-foreground"
                        }`}
                        title={`${t("ov.pending.docDate")}: ${formatDocDate(r.docDate)}`}
                      >
                        {r.docDays === 0
                          ? t("ov.pending.docToday")
                          : t("ov.pending.docDays", { n: r.docDays })}
                      </span>
                    )}
                  </span>
                  <ArrowUpRight
                    className="size-3 text-muted-foreground/50 transition-opacity shrink-0 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100"
                    strokeWidth={2.25}
                  />
                </Link>
              ))}
            </div>
            <OverviewScrollHint
              moreBelow={moreBelow}
              onScrollDown={scrollDown}
            />
            <OverviewScrollbar thumb={thumb} scrollRef={scrollRef} />
          </div>
        </>
      )}
    </GlassPanel>
  );
}

export function PendingPaymentsCard(props: ComponentProps<typeof PendingPaymentsCardInner>) {
  return useEmCard("pending") ? <PendingPaymentsCardInner {...props} /> : <LockedCard titleKey="dash.locked.pending" />;
}
