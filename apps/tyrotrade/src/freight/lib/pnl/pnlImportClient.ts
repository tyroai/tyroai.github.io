import { dvApi, dvBatch, dvRaw } from "@/lib/dataverse";
import { LINE_COLUMNS, LINE_SET, MONTH_COLUMNS, MONTH_SET, type LineRow, type MonthRow } from "@/freight/lib/pnl/pnlRows";
import type { RowDiff } from "@/freight/lib/pnl/pnlDiff";
import { readAll } from "@/freight/lib/pnl/pnlStore";
import type { SourceKind } from "@/freight/lib/pnl/pnlSources";

export { sourceKindOf, type SourceKind } from "@/freight/lib/pnl/pnlSources";

/**
 * `tyro_TradePnlImport` ve iki rakam tablosuna YAZAN tek dosya. Yazma yetkisi sunucuda: yalnız
 * "tyroTrade Security Admin" rolü (tam yetkili adminler) bu tablolara yazabilir ve içe aktarma
 * kayıtlarını okuyabilir; arayüzün düğmeyi gizlemesi yalnız bir kolaylık.
 */

export const IMPORT_SET = "tyro_tradepnlimports";

export interface ImportRecord {
  id: string;
  name: string;
  kind: SourceKind;
  reportMonth: string | null;
  isActive: boolean;
  changes: string | null;
  createdOn: string;
  createdBy: string | null;
}

const IMPORT_SELECT = "tyro_tradepnlimportid,tyro_name,tyro_sourcekind,tyro_reportmonth,tyro_isactive,tyro_changes,createdon,_createdby_value";
const FORMATTED = "OData.Community.Display.V1.FormattedValue";

function values<T>(data: unknown): T[] {
  const v = (data as { value?: unknown } | null)?.value;
  return Array.isArray(v) ? (v as T[]) : [];
}

export async function listImports(): Promise<ImportRecord[]> {
  const data = await dvApi(`/${IMPORT_SET}?$select=${IMPORT_SELECT}&$orderby=createdon desc`, {
    headers: { Prefer: `odata.include-annotations="${FORMATTED}"` },
  });
  return values<Record<string, unknown>>(data).map((r) => ({
    id: String(r.tyro_tradepnlimportid),
    name: String(r.tyro_name ?? ""),
    kind: (r.tyro_sourcekind as SourceKind) ?? "presentation",
    reportMonth: (r.tyro_reportmonth as string) ?? null,
    isActive: r.tyro_isactive === true,
    changes: (r.tyro_changes as string) ?? null,
    createdOn: String(r.createdon ?? ""),
    createdBy: (r[`_createdby_value@${FORMATTED}`] as string) ?? null,
  }));
}

export async function downloadImportFile(id: string): Promise<ArrayBuffer> {
  const res = await dvRaw(`/${IMPORT_SET}(${id})/tyro_file/$value`, {
    headers: { Accept: "application/octet-stream" },
  });
  return res.arrayBuffer();
}

/** Kayıt ETKİSİZ açılır; rakamlar yazıldıktan sonra `activate` ile etkinleşir. */
export async function createImport(input: {
  name: string;
  kind: SourceKind;
  reportMonth: string | null;
  log: string;
  changes: string;
}): Promise<string> {
  const row = (await dvApi(`/${IMPORT_SET}?$select=tyro_tradepnlimportid`, {
    method: "POST",
    headers: { Prefer: "return=representation" },
    body: JSON.stringify({
      tyro_name: input.name,
      tyro_sourcekind: input.kind,
      tyro_reportmonth: input.reportMonth,
      tyro_isactive: false,
      tyro_log: input.log.slice(0, 100000),
      tyro_changes: input.changes.slice(0, 400),
    }),
  })) as { tyro_tradepnlimportid: string };
  return row.tyro_tradepnlimportid;
}

export async function uploadImportFile(id: string, name: string, bytes: ArrayBuffer): Promise<void> {
  await dvRaw(`/${IMPORT_SET}(${id})/tyro_file`, {
    method: "PATCH",
    headers: { "Content-Type": "application/octet-stream", "x-ms-file-name": encodeURIComponent(name) },
    body: bytes,
  });
}

export async function setImportActive(id: string, active: boolean): Promise<void> {
  await dvApi(`/${IMPORT_SET}(${id})`, { method: "PATCH", body: JSON.stringify({ tyro_isactive: active }) });
}

export const MONTH_ID = "tyro_tradepnlmonthid";
export const LINE_ID = "tyro_tradepnlstatementlineid";

/** Tablodaki satırlar, kimlikleriyle (karşılaştırma için). */
export async function readCurrentRows() {
  const [months, lines] = await Promise.all([
    readAll<MonthRow & Record<string, unknown>>(MONTH_SET, [MONTH_ID, ...MONTH_COLUMNS]),
    readAll<LineRow & Record<string, unknown>>(LINE_SET, [LINE_ID, ...LINE_COLUMNS]),
  ]);
  return { months, lines };
}

/** Farkı yazar: önce silme, sonra güncelleme, en son ekleme (anahtar çakışması olmasın). */
export async function applyDiff<R extends object>(
  set: string,
  diff: RowDiff<R>,
  onProgress?: (done: number) => void,
): Promise<void> {
  await dvBatch(
    [
      ...diff.remove.map((id) => ({ method: "DELETE" as const, path: `/${set}(${id})` })),
      ...diff.update.map(({ id, row }) => ({ method: "PATCH" as const, path: `/${set}(${id})`, body: row })),
      ...diff.create.map((row) => ({ method: "POST" as const, path: `/${set}`, body: row })),
    ],
    onProgress,
  );
}
