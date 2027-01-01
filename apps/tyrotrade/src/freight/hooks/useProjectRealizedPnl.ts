import * as React from "react";
import { useProjectExpenseLines } from "@/freight/hooks/useProjectExpenseLines";
import { useProjectInvoices } from "@/freight/hooks/useProjectInvoices";
import { useProjectPurchases } from "@/freight/hooks/useProjectPurchases";
import {
  pnlOf,
  realizedExpenseLines,
  realizedPurchaseLines,
  realizedSalesLines,
  sumUsd,
  type Pnl,
} from "@/freight/lib/selectors/voyageFigures";

export interface ProjectRealizedPnl extends Pnl {
  salesUsd: number;
  purchaseUsd: number;
  expenseUsd: number;
  expenseCount: number;
  fetching: boolean;
  error: string | null;
  any: boolean;
}

export function useProjectRealizedPnl(projectNo: string | null | undefined): ProjectRealizedPnl {
  const { invoices, isFetching: invFetching } = useProjectInvoices(projectNo);
  const { rows: purchaseRows, isFetching: purFetching } = useProjectPurchases(projectNo);
  const expense = useProjectExpenseLines(projectNo);
  return React.useMemo(() => {
    const sales = realizedSalesLines(invoices);
    const purchases = projectNo ? realizedPurchaseLines(purchaseRows) : [];
    const expenses = realizedExpenseLines(expense.rows);
    const salesUsd = sumUsd(sales);
    const purchaseUsd = sumUsd(purchases);
    const expenseUsd = sumUsd(expenses);
    return {
      salesUsd,
      purchaseUsd,
      expenseUsd,
      expenseCount: expenses.length,
      ...pnlOf(salesUsd, purchaseUsd, expenseUsd),
      fetching: invFetching || purFetching || expense.isFetching,
      error: expense.error,
      any: sales.length + purchases.length + expenses.length > 0,
    };
  }, [projectNo, invoices, purchaseRows, expense.rows, expense.isFetching, expense.error, invFetching, purFetching]);
}
