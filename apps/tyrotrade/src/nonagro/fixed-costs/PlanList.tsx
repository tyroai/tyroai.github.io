import type { PlannedCostRow } from "@/freight/lib/dataverse/plannedCosts";
import { formatCurrency, formatDate, formatNumber } from "@/freight/lib/format";
import { useEfcLocale } from "./strings";

export function PlanList({ rows }: { rows: readonly PlannedCostRow[] }) {
  const { t } = useEfcLocale();
  if (rows.length === 0) return null;
  return (
    <div className="efc-tx efc-plan">
      <div className="efc-tx-head">
        {t("fc.pnl.plannedLabel")}
        <span className="efc-num">{formatNumber(rows.length)}</span>
      </div>
      <div className="efc-tx-body">
        <table className="efc-txt">
          <thead>
            <tr>
              <th scope="col">{t("fc.planned.col.date")}</th>
              <th scope="col">{t("fc.budget.col.company")}</th>
              <th scope="col">{t("fc.planned.col.description")}</th>
              <th scope="col" data-num="">{t("fc.col.amount")}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => {
              const company = r.companyName || r.companyCode;
              return (
                <tr key={`${r.dateIso}-${i}`}>
                  <td data-pc="date">{r.dateIso ? formatDate(r.dateIso) : "—"}</td>
                  <td data-pc="party" title={company}>{company || "—"}</td>
                  <td data-pc="text" title={r.description}>{r.description || "—"}</td>
                  <td data-num="" data-pc="amount">{formatCurrency(r.monthlyBudgetUsd)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
