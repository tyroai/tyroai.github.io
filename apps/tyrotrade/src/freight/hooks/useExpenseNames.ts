import * as React from "react";
import { loadExpenseNames } from "@/freight/lib/dataverse/expenseNames";

export function useExpenseNames(company: string, codes: string[]): number {
  const [version, setVersion] = React.useState(0);
  const key = React.useMemo(
    () => [...new Set(codes.filter(Boolean))].sort().join(","),
    [codes]
  );

  React.useEffect(() => {
    if (!key) return;
    let cancelled = false;
    const pairs = key.split(",").map((code) => ({ company, code }));
    loadExpenseNames(pairs)
      .then((changed) => {
        if (changed && !cancelled) setVersion((v) => v + 1);
      })
      .catch((err) => {
        console.warn("[expenseNames] arama başarısız", err);
      });
    return () => {
      cancelled = true;
    };
  }, [company, key]);

  return version;
}
