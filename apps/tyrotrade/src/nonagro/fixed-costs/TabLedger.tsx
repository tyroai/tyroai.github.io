import type { FixedCostRow } from "@/freight/lib/dataverse/fixedCosts";
import type { BudgetTree } from "@/freight/lib/selectors/budgetGroups";
import { ActualLedger } from "./ActualLedger";
import { BudgetLedger } from "./BudgetLedger";
import { useEfcLocale } from "./strings";

/**
 * Bütçe, Planlanan ve Gerçekleşen sekmelerinin gövdesi (yeni tasarım): ilk sekmedeki defterle aynı
 * dil. Hata satırı ve "Yeniden dene" ilk sekmedeki bayrak şeridinin aynısı; arama notu da öyle.
 */
export function EfcTabLedger({
  tab,
  budgetTree,
  plannedTree,
  actualRows,
  error,
  onRetry,
  searchActive,
}: {
  tab: "budget" | "planned" | "actual";
  budgetTree: BudgetTree;
  plannedTree: BudgetTree;
  actualRows: readonly FixedCostRow[];
  error: string | null;
  onRetry: () => void;
  searchActive: boolean;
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
        <ActualLedger rows={actualRows} searchActive={searchActive} emptyText={t("fc.empty")} />
      ) : (
        <BudgetLedger
          tree={tab === "planned" ? plannedTree : budgetTree}
          planned={tab === "planned"}
          searchActive={searchActive}
          emptyText={t("fc.budget.empty")}
        />
      )}
    </>
  );
}
