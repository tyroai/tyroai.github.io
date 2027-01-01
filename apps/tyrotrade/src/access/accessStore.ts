import { fetchSecurityRowFor } from "@/access/securityClient";
import { normalizeUpn, parseSecurityRow, type SecurityRow } from "@/access/securityTable";
import { readBootCache } from "@/lib/bootCache";


export type AccessStatus = "loading" | "ready" | "missing" | "error";

export interface AccessState {
  upn: string;
  status: AccessStatus;
  row: SecurityRow | null;
  error: Error | null;
}

const INITIAL: AccessState = { upn: "", status: "loading", row: null, error: null };

let state: AccessState = INITIAL;
let seq = 0;
const listeners = new Set<() => void>();

function set(next: AccessState) {
  state = next;
  for (const fn of listeners) fn();
}

export function getAccessState(): AccessState {
  return state;
}

export function subscribeAccess(fn: () => void): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function lookupUpn(identity: string | null | undefined): string {
  return normalizeUpn(identity);
}

const ERROR_RETRY_MS = 30_000;
let lastErrorAt = 0;

export function loadAccessRow(identity: string | null | undefined, force = false): void {
  const upn = lookupUpn(identity);
  if (!upn) return;
  if (!force && state.upn === upn && state.status !== "error") return;
  if (!force && state.upn === upn && state.status === "error" && Date.now() - lastErrorAt < ERROR_RETRY_MS) return;
  const token = ++seq;
  const cached = import.meta.env.DEV ? null : (readBootCache(upn) as { row?: Record<string, unknown> } | null)?.row;
  const stale = cached ? parseSecurityRow(cached) : null;
  set(stale ? { upn, status: "ready", row: stale, error: null } : { upn, status: "loading", row: null, error: null });
  fetchSecurityRowFor(upn, force).then(
    (row) => {
      if (token !== seq) return;
      set({ upn, status: row ? "ready" : "missing", row, error: null });
    },
    (err: unknown) => {
      if (token !== seq || stale) return;
      lastErrorAt = Date.now();
      set({ upn, status: "error", row: null, error: err instanceof Error ? err : new Error(String(err)) });
    },
  );
}

export function replaceOwnRow(row: SecurityRow | null): void {
  if (!state.upn) return;
  if (row && normalizeUpn(row.upn) !== state.upn) return;
  seq++;
  set({ upn: state.upn, status: row ? "ready" : "missing", row, error: null });
}

export function clearAccessState(): void {
  seq++;
  set(INITIAL);
}
