/** K&Z okuyucusunun tanıdığı kaynak dosya türleri (adlandırma kalıpları `scripts/build-pnl-*.py`te). */
export type SourceKind = "presentation" | "powerbi" | "budget-csv";

/** Dosya adından kaynağın türü; okuyucunun tanımadığı ad `null` (içe aktarılmaz). */
export function sourceKindOf(name: string): SourceKind | null {
  if (/^TYRO International Presentation .+\.xlsx$/i.test(name)) return "presentation";
  if (/^(Realized|Budget) P&L (\(\d{2}-\d{2}\)|\d{2}-\d{2})\.xlsx$/i.test(name)) return "powerbi";
  if (/^\d{4}-\d{4} TYRO International Budget-final.*\.csv$/i.test(name)) return "budget-csv";
  return null;
}
