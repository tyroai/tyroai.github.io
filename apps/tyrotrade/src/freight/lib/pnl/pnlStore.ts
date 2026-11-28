import * as React from "react";
import { dvApi } from "@/lib/dataverse";
import {
  LINE_COLUMNS,
  LINE_SET,
  MONTH_COLUMNS,
  MONTH_SET,
  fromRows,
  latestStatements,
  statementIndex,
  type LineRow,
  type MonthRow,
  type PnlData,
} from "@/freight/lib/pnl/pnlRows";
import type { PnlStatement } from "@/freight/data/pnlStatements";

/**
 * K&Z verisinin ekrandaki TEK kaynağı: Dataverse'teki (tyro) iki tablo, giriş yapmış kullanıcının
 * belirteciyle. Pakete rakam girmez; giriş yapmayan hiçbir şey göremez.
 *
 * Sayfa oturumu boyunca bir kez okunur (iki tablo, bugün ~1.500 satır) ve bellekte tutulur;
 * içe aktarma bittiğinde `reloadPnlData()` herkesi tazeler. "Okunamadı" bir durumdur, "veri yok"
 * değil — kartlar ikisini ayrı cümleyle söyler.
 */

export interface PnlView extends PnlData {
  /** Mali yıl başına en yeni sunum (Kompakt sekmesi). */
  statements: Record<string, PnlStatement>;
  /** Sunumu olan aylar, en yeniden eskiye (Sunum düğmesi). */
  index: { fy: string; monthKey: string }[];
}

export type PnlState =
  | { status: "loading"; data: null; error: null }
  | { status: "ready"; data: PnlView; error: null }
  | { status: "error"; data: null; error: string };

const API_PATH = "/api/data/v9.2";

/** Bütün sayfalar; `@odata.nextLink` tam adres döner, API kökü kesilip yeniden istenir. */
export async function readAll<T>(set: string, columns: readonly string[]): Promise<T[]> {
  const out: T[] = [];
  let path: string | null = `/${set}?$select=${columns.join(",")}`;
  while (path) {
    const page = (await dvApi(path, { headers: { Prefer: "odata.maxpagesize=5000" } })) as {
      value?: T[];
      "@odata.nextLink"?: string;
    } | null;
    out.push(...(page?.value ?? []));
    const next = page?.["@odata.nextLink"];
    path = next ? next.slice(next.indexOf(API_PATH) + API_PATH.length) : null;
  }
  return out;
}

export async function fetchPnlRows(): Promise<{ months: MonthRow[]; lines: LineRow[] }> {
  const [months, lines] = await Promise.all([
    readAll<MonthRow>(MONTH_SET, MONTH_COLUMNS),
    readAll<LineRow>(LINE_SET, LINE_COLUMNS),
  ]);
  return { months, lines };
}

function view(data: PnlData): PnlView {
  return { ...data, statements: latestStatements(data.archive), index: statementIndex(data.archive) };
}

let state: PnlState = { status: "loading", data: null, error: null };
let inflight: Promise<void> | null = null;
let loaded = false;
const listeners = new Set<() => void>();

function set(next: PnlState) {
  state = next;
  listeners.forEach((l) => l());
}

function load(): Promise<void> {
  inflight ??= fetchPnlRows()
    .then(({ months, lines }) => set({ status: "ready", data: view(fromRows(months, lines)), error: null }))
    .catch((e: unknown) => set({ status: "error", data: null, error: e instanceof Error ? e.message : String(e) }))
    .finally(() => {
      inflight = null;
      loaded = true;
    });
  return inflight;
}

/** İçe aktarmadan sonra: ekrandaki her kart yeni rakamı okusun. Eski veri o arada ekranda kalır. */
export function reloadPnlData(): Promise<void> {
  return load();
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  if ((!loaded || state.status === "error") && !inflight) void load();
  return () => listeners.delete(cb);
}

/** K&Z verisi; ilk çağıran okumayı başlatır, sonrakiler aynı sonucu paylaşır. */
export function usePnlData(): PnlState {
  return React.useSyncExternalStore(subscribe, () => state, () => state);
}
