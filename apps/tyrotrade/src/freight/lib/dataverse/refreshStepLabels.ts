const STEP_KEY: Record<string, string> = {
  "Döviz Kurları": "freight.refreshStep.fx",
  Projeler: "freight.refreshStep.projects",
  "Proje Satırları": "freight.refreshStep.lines",
  "Alt Projeler": "freight.refreshStep.subProjects",
  "Alt Proje Satırları": "freight.refreshStep.subProjectLines",
  "Gemi Planı": "freight.refreshStep.shipPlan",
  "Gemi Bilgileri": "freight.refreshStep.vessels",
  "Tahmini Gider Toplamı": "freight.refreshStep.estExpense",
  "Gerçekleşen Satış": "freight.refreshStep.realSales",
  "Gerçekleşen Satınalma": "freight.refreshStep.realPurchase",
  "Satış Toplamları": "freight.refreshStep.salesTotals",
  "Satınalma Toplamları": "freight.refreshStep.purchaseTotals",
  "Bütçe Toplamları": "freight.refreshStep.budgetTotals",
};

export function refreshStepLabel(
  label: string | null | undefined,
  t: (key: string) => string
): string {
  if (!label) return "—";
  const key = STEP_KEY[label];
  if (!key) return label;
  const out = t(key);
  return out === key ? label : out;
}
