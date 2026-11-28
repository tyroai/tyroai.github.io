import type { Voyage } from "./model";
import { ExpenseSheet } from "./sheets/ExpenseSheet";
import { PlSheet } from "./sheets/PlSheet";

export type MoneySheet = "expense" | "pl";

/**
 * Sefer dosyasından açılan dökümler, bu sayfanın dilinde: Gider (kalem kalem tahmini ve gerçekleşen)
 * ve K&Z (satış · alım · gider). Rakamlar Sefer Takibi'ndeki kartların kancalarından
 * (`useExpenseComparison`, `useBudgetSales`); burada yeniden hesaplanmaz.
 */
export function MoneySheets({ v, open, onOpen }: { v: Voyage; open: MoneySheet | null; onOpen: (s: MoneySheet | null) => void }) {
  return (
    <>
      <ExpenseSheet v={v} open={open === "expense"} onOpenChange={(o) => onOpen(o ? "expense" : null)} />
      <PlSheet v={v} open={open === "pl"} onOpenChange={(o) => onOpen(o ? "pl" : null)} />
    </>
  );
}
