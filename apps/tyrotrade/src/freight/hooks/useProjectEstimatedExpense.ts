import * as React from "react";
import { getDataverseClient } from "@/freight/lib/dataverse";
import { readCache, writeCache } from "@/freight/lib/storage/entityCache";
import { EXPENSE_COLUMNS } from "@/freight/lib/dataverse/columnOrder";
import { projectEstimateSplit } from "@/freight/lib/dataverse/v2/estimate";

const ENTITY_SET = "mserp_tryaiotherexpenseentities";

export interface UseProjectEstimatedExpenseReturn {
  /** Raw estimated-expense rows for the current project. */
  rows: Record<string, unknown>[];
  /** True while a fresh fetch is in flight. */
  isFetching: boolean;
  /** ISO timestamp of the most recent fetch (or null on first mount). */
  fetchedAt: string | null;
  /** Network / parse error message surfaced to the UI, if any. */
  error: string | null;
}

/** Eski yol: plan ve başlık bağıyla iki ayrı istek. */
async function legacyEstimateSplit(projectNo: string) {
  const client = getDataverseClient();
  const query = (fk: string) =>
    client.listAll<Record<string, unknown>>(ENTITY_SET, {
      $filter: `${fk} eq '${projectNo}'`,
      $select: EXPENSE_COLUMNS.join(","),
    });
  const [planRes, headerRes] = await Promise.all([query("mserp_tryplanprojectid"), query("mserp_etgtryprojid")]);
  return { plan: planRes.value, header: headerRes.value };
}

/**
 * 🔒 Read-only — fetch estimated-expense rows for one project on demand.
 *
 * Why this exists: the master `tyro:dv:mserp_tryaiotherexpenseentities`
 * cache was retired (its per-project totals are now stored as a pre-
 * aggregated synthetic cache for composer P&L). Raw line lists (one row
 * per expenseType × project) are still needed for:
 *   - `EstimatedExpenseCard` — per-line Freight/Insurance/Customs rows
 *     with their unit price × tons math
 *   - `BudgetSalesCard` — "Tahmini" side of the realised P&L view
 *   - Veri Yönetimi → "Tahmini Gider" tab — raw row inspector
 *
 * Behaviour mirrors `useProjectInvoices`:
 *   - Triggers a fresh `listAll` server-side filter every time the
 *     `projectNo` changes; cancels in-flight when it changes again.
 *   - Stores results into the shared
 *     `tyro:dv:mserp_tryaiotherexpenseentities` cache slot so the
 *     Veri Yönetimi inspector tab can read the same data without
 *     re-fetching. Defensive client-side filter on `mserp_etgtryprojid`
 *     guards against showing rows from a previously-selected project.
 *   - Accepts EITHER a parent projectNo OR a sub-project ID (the FK
 *     accepts either form on this TYRO tenant).
 */
export function useProjectEstimatedExpense(
  projectNo: string | null | undefined
): UseProjectEstimatedExpenseReturn {
  const [isFetching, setIsFetching] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [refreshTick, setRefreshTick] = React.useState(0);

  React.useEffect(() => {
    if (!projectNo) return;
    let cancelled = false;
    setIsFetching(true);
    setError(null);
    (async () => {
      try {
        // Estimate rows land on EITHER FK; neither view is universally
        // complete. Keep the FULLER one (higher unit total) — same rule as
        // the tenant aggregate (reconcileEstimatedExpense) so the card
        // matches the table. New entity first, old two-request path on error.
        const { plan, header } = await projectEstimateSplit(projectNo, legacyEstimateSplit);
        if (cancelled) return;
        const unitSum = (rows: Record<string, unknown>[]) =>
          rows.reduce((s, r) => s + (Number(r.mserp_expamountusdd) || 0), 0);
        const chosen =
          unitSum(header) > unitSum(plan) ? header : plan;
        writeCache(ENTITY_SET, {
          fetchedAt: new Date().toISOString(),
          value: chosen,
          totalCount: chosen.length,
        });
        setRefreshTick((n) => n + 1);
      } catch (err) {
        if (cancelled) return;
        // eslint-disable-next-line no-console
        console.warn(
          `[useProjectEstimatedExpense] fetch failed for ${projectNo}:`,
          err
        );
        setError(err instanceof Error ? err.message : String(err));
      } finally {
        if (!cancelled) setIsFetching(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [projectNo]);

  return React.useMemo(() => {
    const cached = readCache<Record<string, unknown>>(ENTITY_SET);
    const all = cached?.value ?? [];
    if (!projectNo) {
      return {
        rows: [],
        isFetching,
        fetchedAt: cached?.fetchedAt ?? null,
        error,
      };
    }
    // Chosen rows carry EITHER FK (plan or header) = this project.
    const projectRows = all.filter(
      (r) =>
        r["mserp_tryplanprojectid"] === projectNo ||
        r["mserp_etgtryprojid"] === projectNo
    );
    return {
      rows: projectRows,
      isFetching,
      fetchedAt: cached?.fetchedAt ?? null,
      error,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectNo, isFetching, error, refreshTick]);
}
