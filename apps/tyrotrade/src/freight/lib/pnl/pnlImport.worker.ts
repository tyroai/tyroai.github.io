/**
 * DEMO: P&L aktarımı (Pyodide + Python betikleri) demoda yok — betikler ve Pyodide paketi
 * kaynağın sunucusundan geliyor. Arayüz açılır; dosya okunmak istenince anlaşılır bir hata döner.
 */
export type SourceDir = "em-presentations" | "powerbi-exports";
export interface WorkerSource {
  name: string;
  dir: SourceDir;
  bytes: ArrayBuffer;
}
export type WorkerCall = { op: "month"; bytes: ArrayBuffer } | { op: "build"; sources: WorkerSource[] };
export type WorkerRequest = WorkerCall & { id: number };
export interface WorkerReply {
  id: number;
  ok: boolean;
  result?: unknown;
  error?: string;
  log?: string;
}

const ctx = self as unknown as {
  postMessage(m: WorkerReply): void;
  onmessage: ((e: MessageEvent<WorkerRequest>) => void) | null;
};
ctx.onmessage = (e) => {
  ctx.postMessage({
    id: e.data.id,
    ok: false,
    error: "Demo: P&L dosyası aktarımı bu sürümde kapalı (veriler kurgusal ve sabit).",
  });
};
