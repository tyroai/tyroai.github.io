
import { getFieldLabel } from "@/freight/lib/dataverse/fieldLabels";

export interface ExcelSheetSpec {
  name: string;
  rows: Record<string, unknown>[];
  columns: readonly string[];
}

function sanitiseSheetName(name: string): string {
  return name.replace(/[[\]:*?/\\]/g, " ").trim().slice(0, 31) || "Sayfa";
}

function cellValue(
  row: Record<string, unknown>,
  col: string
): string | number | boolean {
  const raw = row[col];
  const formatted = row[`${col}@OData.Community.Display.V1.FormattedValue`];
  const labelLike =
    typeof formatted === "string" && /\p{L}/u.test(formatted);
  if (typeof raw === "number" && Number.isFinite(raw)) {
    return labelLike ? (formatted as string) : raw;
  }
  if (typeof raw === "boolean") {
    return labelLike ? (formatted as string) : raw;
  }
  const v = formatted ?? raw;
  if (v === null || v === undefined) return "";
  return String(v);
}

export async function exportSheetsToExcel(
  sheets: ExcelSheetSpec[],
  fileNameBase: string
): Promise<number> {
  const nonEmpty = sheets.filter((s) => s.rows.length > 0);
  if (nonEmpty.length === 0) return 0;

  const XLSX = await import("xlsx");
  const wb = XLSX.utils.book_new();
  const usedNames = new Set<string>();

  for (const sheet of nonEmpty) {
    const header = sheet.columns.map((c) => getFieldLabel(c) || c);
    const data = sheet.rows.map((r) =>
      sheet.columns.map((c) => cellValue(r, c))
    );
    const ws = XLSX.utils.aoa_to_sheet([header, ...data]);
    ws["!cols"] = sheet.columns.map((_c, i) => {
      let w = header[i].length;
      for (const row of data.slice(0, 50)) {
        const len = String(row[i] ?? "").length;
        if (len > w) w = len;
      }
      return { wch: Math.min(Math.max(w + 2, 10), 44) };
    });
    let name = sanitiseSheetName(sheet.name);
    let n = 2;
    while (usedNames.has(name)) {
      name = sanitiseSheetName(`${sheet.name} (${n})`);
      n += 1;
    }
    usedNames.add(name);
    XLSX.utils.book_append_sheet(wb, ws, name);
  }

  const stamp = new Date();
  const pad = (x: number) => String(x).padStart(2, "0");
  const fileName = `${fileNameBase}-${stamp.getFullYear()}${pad(stamp.getMonth() + 1)}${pad(stamp.getDate())}-${pad(stamp.getHours())}${pad(stamp.getMinutes())}.xlsx`;
  XLSX.writeFile(wb, fileName, { compression: true });
  return nonEmpty.length;
}
