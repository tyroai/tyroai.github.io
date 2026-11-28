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
  /** Gerçekleşen gider satırı sayısı (Gider Karşılaştırması'ndaki "kayıt"). */
  expenseCount: number;
  /** Üç zincirden biri sürüyor: rakam henüz son hali değil. */
  fetching: boolean;
  /** Gider zinciri hata verdiyse metni; "soramadık" ile "yok" ayrı kalsın. */
  error: string | null;
  /** Herhangi bir gerçekleşen kayıt var mı (satış, alım ya da gider). */
  any: boolean;
}

/**
 * Bir seferin gerçekleşen K&Z'si: Sefer Takibi'nin Bütçe ve Satış kartıyla aynı üç kaynak (satış
 * faturaları, alım faturaları, gider satırları) ve aynı hesap (`voyageFigures`). Proje başına ağa
 * çıkar; aynı anda tek sefer için çağrılır (ayrıntı paneli).
 */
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
