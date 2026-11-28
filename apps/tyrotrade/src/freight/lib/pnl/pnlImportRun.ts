import { diffRows, diffSize, type RowDiff } from "@/freight/lib/pnl/pnlDiff";
import {
  LINE_COLUMNS,
  LINE_SET,
  MONTH_COLUMNS,
  MONTH_SET,
  toRows,
  type LineRow,
  type MonthRow,
  type PnlData,
} from "@/freight/lib/pnl/pnlRows";
import {
  LINE_ID,
  MONTH_ID,
  applyDiff,
  createImport,
  downloadImportFile,
  listImports,
  readCurrentRows,
  setImportActive,
  sourceKindOf,
  uploadImportFile,
  type ImportRecord,
  type SourceKind,
} from "@/freight/lib/pnl/pnlImportClient";
import { reloadPnlData } from "@/freight/lib/pnl/pnlStore";
import type { SourceDir, WorkerCall, WorkerReply, WorkerRequest, WorkerSource } from "./pnlImport.worker";

/**
 * İçe aktarma iki adımdır ve ilki HİÇBİR ŞEY YAZMAZ:
 *
 * 1. `preparePnlImport` — etkin kaynak dosyaların hepsi (Dataverse'te saklı) + yeni dosya tarayıcıda
 *    Python'a okutulur, çıkan rakamlar tablodakilerle karşılaştırılır. Aynı aya ait eski sunum ve
 *    aynı adlı dosya yerini yeniye bırakır. Sonuç bir önizleme: kaç satır eklenecek/değişecek/silinecek.
 * 2. `applyPnlImport` — onaydan sonra: dosya ETKİSİZ bir kayıt olarak saklanır, rakamlar yazılır,
 *    en son dosya etkinleşir ve eskisi düşer. Yarıda kalırsa bir sonraki içe aktarma kaldığı yeri
 *    düzeltir — her koşu bütün kaynaklardan baştan hesaplar.
 */

export type ImportStage = "python" | "month" | "sources" | "build" | "compare" | "save" | "rows";

export class PnlImportError extends Error {
  constructor(message: string, readonly log = "") {
    super(message);
  }
}

export interface PreparedImport {
  name: string;
  kind: SourceKind;
  bytes: ArrayBuffer;
  reportMonth: string | null;
  replaces: ImportRecord[];
  sourceCount: number;
  data: PnlData;
  log: string;
  months: RowDiff<MonthRow>;
  lines: RowDiff<LineRow>;
  /** Tablodaki satırların çeyreğinden fazlası silinecekse önizleme bunu ayrıca uyarır. */
  largeDelete: boolean;
}

const dirOf = (kind: SourceKind): SourceDir => (kind === "powerbi" ? "powerbi-exports" : "em-presentations");

class PnlWorker {
  private worker = new Worker(new URL("./pnlImport.worker.ts", import.meta.url), { type: "module" });
  private seq = 0;
  private waiting = new Map<number, (r: WorkerReply) => void>();

  constructor() {
    this.worker.onmessage = (e: MessageEvent<WorkerReply>) => {
      this.waiting.get(e.data.id)?.(e.data);
      this.waiting.delete(e.data.id);
    };
    this.worker.onerror = (e) => {
      for (const done of this.waiting.values()) done({ id: -1, ok: false, error: e.message || "worker error" });
      this.waiting.clear();
    };
  }

  call(req: WorkerCall): Promise<WorkerReply> {
    const id = ++this.seq;
    return new Promise((resolve) => {
      this.waiting.set(id, resolve);
      this.worker.postMessage({ ...req, id } as WorkerRequest);
    });
  }

  terminate() {
    this.worker.terminate();
  }
}

async function inBatches<T, R>(items: T[], size: number, fn: (t: T) => Promise<R>): Promise<R[]> {
  const out: R[] = [];
  for (let i = 0; i < items.length; i += size) out.push(...(await Promise.all(items.slice(i, i + size).map(fn))));
  return out;
}

export async function preparePnlImport(
  file: { name: string; bytes: ArrayBuffer },
  onStage: (s: ImportStage) => void,
): Promise<PreparedImport> {
  const kind = sourceKindOf(file.name);
  if (!kind) throw new PnlImportError("unknown-file");
  const worker = new PnlWorker();
  try {
    onStage("python");
    const active = (await listImports()).filter((i) => i.isActive);
    let reportMonth: string | null = null;
    if (kind === "presentation") {
      onStage("month");
      const r = await worker.call({ op: "month", bytes: file.bytes });
      if (!r.ok) throw new PnlImportError(r.error ?? "month", r.log);
      reportMonth = String(r.result);
    }
    const replaces = active.filter(
      (i) => i.name === file.name || (kind === "presentation" && i.kind === "presentation" && i.reportMonth === reportMonth),
    );
    const keep = active.filter((i) => !replaces.includes(i));
    onStage("sources");
    const kept = await inBatches(keep, 3, async (i): Promise<WorkerSource> => ({
      name: i.name, dir: dirOf(i.kind), bytes: await downloadImportFile(i.id),
    }));
    onStage("build");
    const built = await worker.call({
      op: "build",
      sources: [...kept, { name: file.name, dir: dirOf(kind), bytes: file.bytes }],
    });
    if (!built.ok) throw new PnlImportError(built.error ?? "build", built.log);
    const data = built.result as PnlData;
    onStage("compare");
    const desired = toRows(data);
    const current = await readCurrentRows();
    const months = diffRows(current.months, desired.months, MONTH_ID, MONTH_COLUMNS);
    const lines = diffRows(current.lines, desired.lines, LINE_ID, LINE_COLUMNS);
    const existing = current.months.length + current.lines.length;
    return {
      name: file.name, kind, bytes: file.bytes, reportMonth, replaces, sourceCount: kept.length + 1,
      data, log: built.log ?? "", months, lines,
      largeDelete: existing > 0 && (months.remove.length + lines.remove.length) / existing > 0.25,
    };
  } finally {
    worker.terminate();
  }
}

export function changeSummary(p: PreparedImport): string {
  const part = (d: RowDiff<unknown>) => `+${d.create.length} ~${d.update.length} -${d.remove.length}`;
  return `${p.reportMonth ?? p.kind} · aylık ${part(p.months)} · tablo ${part(p.lines)}`;
}

export function hasChanges(p: PreparedImport): boolean {
  return diffSize(p.months) + diffSize(p.lines) > 0;
}

export async function applyPnlImport(p: PreparedImport, onStage: (s: ImportStage) => void): Promise<void> {
  onStage("save");
  const id = await createImport({
    name: p.name, kind: p.kind, reportMonth: p.reportMonth, log: p.log, changes: changeSummary(p),
  });
  await uploadImportFile(id, p.name, p.bytes);
  onStage("rows");
  await applyDiff(MONTH_SET, p.months);
  await applyDiff(LINE_SET, p.lines);
  await setImportActive(id, true);
  for (const old of p.replaces) await setImportActive(old.id, false);
  await reloadPnlData();
}
