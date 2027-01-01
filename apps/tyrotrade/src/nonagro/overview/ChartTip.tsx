import type { Point } from "@/freight/components/dashboard/pnlPoint";
import { formatNumber } from "@/freight/lib/format";
import { useEoLocale as useLocale } from "./strings";

const Row = ({ label, value }: { label: string; value: string }) => (
  <div>
    <span>{label}</span>
    <span>{value}</span>
  </div>
);

export function ChartTip({ p, hasBudget, usd }: { p: Point; hasBudget: boolean; usd: (v: number) => string }) {
  const { t, locale } = useLocale();
  const tons = (v: number) => `${formatNumber(v, 0)} t`;
  const r = p.realized;
  const diff = p.budgetPl != null && p.realizedPl != null ? p.realizedPl - p.budgetPl : null;
  return (
    <>
      <b>{p.monthLabel}</b>
      {p.budget ? (
        <>
          <div className="h">
            <span><i className="eo-dot" />{t("eo.bullet.budget")}</span>
            <span>{usd(p.budget.netPlUsd)}</span>
          </div>
          <Row label={t("dash.pnl.budgetAmount")} value={usd(p.budget.budgetAmountUsd)} />
          <Row label={t("dash.pnl.qty")} value={tons(p.budget.budgetQtyTons)} />
        </>
      ) : (
        hasBudget && <p className="na">{t("dash.pnl.noMonthBudget")}</p>
      )}
      {r && (
        <>
          <div className="h">
            <span lang={locale}>
              <i className="eo-dot" data-k="re" />
              {p.usesNetPl ? `${t("eo.bullet.realized")} · ${t("dash.pnl.realizedNetPl")}` : t("eo.bullet.realized")}
            </span>
            <span>{usd(p.realizedPl ?? r.plUsd)}</span>
          </div>
          <Row label={t("dash.pnl.revenue")} value={usd(r.revenueUsd)} />
          <Row label={t("dash.pnl.qty")} value={tons(r.qtyTons)} />
          {p.usesNetPl && <Row label={t("dash.pnl.pl")} value={usd(r.plUsd)} />}
          <Row label={t("dash.pnl.fixCost")} value={usd(r.fixCostUsd)} />
          <Row label={t("dash.pnl.ebitda")} value={usd(r.ebitdaUsd)} />
        </>
      )}
      {diff != null && (
        <div className="h">
          <span>{t("eo.chart.diff")}</span>
          <span>{(diff >= 0 ? "+" : "") + usd(diff)}</span>
        </div>
      )}
    </>
  );
}
