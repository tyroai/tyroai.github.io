import type { EstimateItem, RealizedItem } from "@/freight/hooks/useExpenseComparison";
import { expenseLabel } from "@/freight/lib/dataverse/expenseNames";
import type { RealizedExpenseLine, RealizedTradeLine } from "@/freight/lib/selectors/voyageFigures";


type T = (key: string, vars?: Record<string, string | number>) => string;
export type Cell = string | number | null;
export interface XlsxSheet {
  name: string;
  header: string[];
  rows: Cell[][];
}

interface EstTradeLine {
  label: string;
  tons: number;
  price: number;
  totalNative: number;
}
interface EstExpenseLine {
  code?: string;
  name?: string;
  tons: number;
  unitPriceUsd: number;
  totalUsd: number;
}

export interface PlInput {
  lineCurrency: string;
  expenseCompany: string;
  tahminiSalesLines: readonly EstTradeLine[];
  tahminiPurchaseLines: readonly EstTradeLine[];
  tahminiExpenseLines: readonly EstExpenseLine[];
  gerceklesenSalesLines: readonly RealizedTradeLine[];
  gerceklesenPurchaseLines: readonly RealizedTradeLine[];
  gerceklesenExpenseLines: readonly RealizedExpenseLine[];
  tahminiSatisUsd: number;
  tahminiAlimUsd: number;
  tahminiGiderUsd: number;
  gerceklesenSatisUsd: number;
  gerceklesenAlimUsd: number;
  gerceklesenGiderUsd: number;
  tahminiKZ: number;
  gerceklesenKZ: number;
  tahminiMargin: number | null;
  gerceklesenMargin: number | null;
}

const blank = (s: string | null | undefined): Cell => (s && s.trim() ? s.trim() : null);
const day = (iso: string | null): Cell => (iso ? iso.slice(0, 10) : null);
const signedNative = (native: number, usd: number): number => (usd < 0 ? -Math.abs(native) : Math.abs(native));

export function estimateExpenseLabel(company: string, l: { code?: string; name?: string }): string {
  const code = (l.code ?? "").trim();
  const own = (l.name ?? "").trim();
  const looked = expenseLabel(company, code);
  return own && own !== code && own !== "Diğer" ? own : looked !== code ? looked : own || code;
}

export function expenseSheets(t: T, realized: readonly RealizedItem[], estimate: readonly EstimateItem[]): XlsxSheet[] {
  return [
    {
      name: t("evo.xs.realized"),
      header: [t("evo.xl.col.item"), t("evo.xl.col.code"), t("evo.ps.expNo"), t("evo.xl.col.desc"), t("evo.xl.col.date"), t("evo.xl.col.cur"), t("evo.xl.col.native"), t("evo.xl.col.rate"), t("evo.xl.col.usd")],
      rows: realized.flatMap((it) =>
        it.records.map((r) => [it.name, it.code === "—" ? null : it.code, blank(r.expenseNum), blank(r.description), day(r.transDate), blank(r.currency), signedNative(r.nativeAmount, r.usd), r.rate || null, r.usd]),
      ),
    },
    {
      name: t("evo.xs.estimated"),
      header: [t("evo.xl.col.item"), t("evo.xl.col.code"), t("evo.xl.col.tons"), t("evo.xl.col.unitUsd"), t("evo.xl.col.usd")],
      rows: estimate.map((e) => [e.name, e.code === "—" ? null : e.code, e.tons, e.unitPriceUsd, e.totalUsd]),
    },
  ];
}

export function plSheets(t: T, b: PlInput): XlsxSheet[] {
  const cur = b.lineCurrency;
  const sum = (label: string, est: number, real: number): Cell[] => [label, est, real, real - est];
  const est = t("evo.xs.estimated");
  const real = t("evo.xs.realized");
  const yes = t("evo.xl.yes");
  const estTrade = (section: string, l: EstTradeLine): Cell[] => [section, est, l.label, null, null, l.tons, l.price, cur, l.totalNative, cur === "USD" ? l.totalNative : null, null];
  const realTrade = (section: string, l: RealizedTradeLine): Cell[] => [section, real, l.label, blank(l.orderNo), blank(l.invoiceNo), l.tons || null, null, l.nativeCurrency, l.nativeAmount, l.totalUsd, null];
  return [
    {
      name: t("evo.xl.summary"),
      header: ["", est, real, t("evo.xs.diff")],
      rows: [
        sum(t("evo.ps.sales"), b.tahminiSatisUsd, b.gerceklesenSatisUsd),
        sum(t("evo.ps.purchase"), b.tahminiAlimUsd, b.gerceklesenAlimUsd),
        sum(t("evo.ps.expense"), b.tahminiGiderUsd, b.gerceklesenGiderUsd),
        sum(t("evo.ps.pl"), b.tahminiKZ, b.gerceklesenKZ),
        [t("evo.xl.col.margin"), b.tahminiMargin, b.gerceklesenMargin, null],
      ],
    },
    {
      name: t("evo.xl.lines"),
      header: [t("evo.xl.col.section"), t("evo.xl.col.side"), t("evo.xl.col.item"), t("evo.ps.order"), t("evo.xl.col.doc"), t("evo.xl.col.tons"), t("evo.xl.col.unit"), t("evo.xl.col.cur"), t("evo.xl.col.native"), t("evo.xl.col.usd"), t("evo.xl.col.reflection")],
      rows: [
        ...b.tahminiSalesLines.map((l) => estTrade(t("evo.ps.sales"), l)),
        ...b.gerceklesenSalesLines.map((l) => realTrade(t("evo.ps.sales"), l)),
        ...b.tahminiPurchaseLines.map((l) => estTrade(t("evo.ps.purchase"), l)),
        ...b.gerceklesenPurchaseLines.map((l) => realTrade(t("evo.ps.purchase"), l)),
        ...b.tahminiExpenseLines.map((l): Cell[] => [t("evo.ps.expense"), est, estimateExpenseLabel(b.expenseCompany, l), null, blank(l.code), l.tons, l.unitPriceUsd, "USD", l.totalUsd, l.totalUsd, null]),
        ...b.gerceklesenExpenseLines.map((l): Cell[] => [t("evo.ps.expense"), real, l.label, null, blank(l.expensenum), null, null, "USD", l.totalUsd, l.totalUsd, l.isReflection ? yes : null]),
      ],
    },
  ];
}

export function excelFileName(kind: string, voyage: string, projectNo: string): string {
  const safe = (s: string) => s.replace(/[\\/:*?"<>|]/g, " ").replace(/\s+/g, " ").trim();
  return `${[kind, voyage, projectNo].map(safe).filter(Boolean).join(" - ")}.xlsx`;
}

export async function downloadXlsx(fileName: string, sheets: readonly XlsxSheet[]): Promise<void> {
  const XLSX = await import("xlsx");
  const book = XLSX.utils.book_new();
  const used = new Set<string>();
  for (const s of sheets) {
    const ws = XLSX.utils.aoa_to_sheet([s.header, ...s.rows]);
    for (const cell of Object.values(ws)) if (cell && typeof cell === "object" && "t" in cell && cell.t === "n") cell.z = "#,##0.00##";
    ws["!cols"] = s.header.map((h, i) => ({
      wch: Math.min(48, Math.max(10, h.length + 2, ...s.rows.slice(0, 200).map((r) => String(r[i] ?? "").length + 2))),
    }));
    let name = s.name.replace(/[[\]:*?/\\]/g, " ").trim().slice(0, 31) || "Sheet";
    for (let n = 2; used.has(name.toLowerCase()); n++) name = `${s.name.slice(0, 28)} ${n}`;
    used.add(name.toLowerCase());
    XLSX.utils.book_append_sheet(book, ws, name);
  }
  XLSX.writeFile(book, fileName, { compression: true });
}
