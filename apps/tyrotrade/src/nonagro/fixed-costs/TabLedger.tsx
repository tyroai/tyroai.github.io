import type { FixedCostRow } from "@/freight/lib/dataverse/fixedCosts";
import type { BudgetTree } from "@/freight/lib/selectors/budgetGroups";
import { ActualLedger } from "./ActualLedger";
import { BudgetLedger } from "./BudgetLedger";
import { useEfcLocale } from "./strings";

export function EfcTabLedger({
  tab,
  budgetTree,
  plannedTree,
  actualRows,
  actualTotal,
  error,
  onRetry,
  searchActive,
  onFilterByValue,
}: {
  tab: "budget" | "planned" | "actual";
  budgetTree: BudgetTree;
  plannedTree: BudgetTree;
  actualRows: readonly FixedCostRow[];
  actualTotal: number;
  error: string | null;
  onRetry: () => void;
  searchActive: boolean;
  onFilterByValue?: (field: string, value: string) => void;
}) {
  const { t } = useEfcLocale();
  return (
    <>
      {(error || searchActive) && (
        <div className="efc-flags">
          {error && (
            <span data-bad="">
              {t("fc.error")} {error}
            </span>
          )}
          {searchActive && <span>{t("fc.pnl.searchNote")}</span>}
          {error && (
            <button type="button" className="efc-chipbtn" onClick={onRetry}>
              {t("fc.retry")}
            </button>
          )}
        </div>
      )}
      {tab === "actual" ? (
        <ActualLedger
          rows={actualRows}
          totalRows={actualTotal}
          searchActive={searchActive}
          emptyText={t("fc.empty")}
          onFilterByValue={onFilterByValue}
        />
      ) : (
        <BudgetLedger
          tree={tab === "planned" ? plannedTree : budgetTree}
          planned={tab === "planned"}
          searchActive={searchActive}
          emptyText={t("fc.budget.empty")}
          onFilterByValue={onFilterByValue}
        />
      )}
    </>
  );
}
