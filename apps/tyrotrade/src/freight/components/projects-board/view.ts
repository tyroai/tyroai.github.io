import type { SortState } from "@/freight/components/data-management/EntityRowsTable";
import { applyColumnOrder, isDefaultOrder } from "@/freight/lib/columnOrderStore";
import { PROJECT_COLUMNS } from "@/freight/lib/dataverse/columnOrder";
import { BOARD_COLUMNS, NO_SEGMENT, groupBySegment, isOpen, type Group, type Row } from "./model";


export const SEGMENT_FIELD = "mserp_tryprojectsegment";
export const COLUMN_ORDER_ID = "projects";
export const FLAT = "\u0000all";
export const KEEP_COLUMNS: ReadonlySet<string> = new Set(["mserp_projid", "mserp_projname", "mserp_status"]);

export function defaultColumns(grouped: boolean): string[] {
  const out: string[] = [...BOARD_COLUMNS];
  if (!grouped) out.splice(out.indexOf("mserp_status") + 1, 0, SEGMENT_FIELD);
  return out;
}

export function boardColumns(grouped: boolean, saved: readonly string[]): string[] {
  return applyColumnOrder(defaultColumns(grouped), [...saved]);
}

export function isCustomOrder(grouped: boolean, saved: readonly string[]): boolean {
  return !isDefaultOrder(defaultColumns(grouped), [...saved]);
}

export function moveColumn(cols: readonly string[], from: number, to: number): string[] | null {
  if (from === to || from < 0 || to < 0 || from >= cols.length || to >= cols.length) return null;
  const next = [...cols];
  const [moved] = next.splice(from, 1);
  next.splice(to, 0, moved);
  return next;
}

export function mergeColumnOrder(saved: readonly string[], visible: readonly string[]): string[] {
  const all = applyColumnOrder([...new Set<string>([...PROJECT_COLUMNS, ...visible])], [...saved]);
  const shown = new Set(visible);
  let k = 0;
  return all.map((f) => (shown.has(f) ? visible[k++] : f));
}

export function nextSort(sort: SortState | null, field: string): SortState {
  if (sort?.field === field) return { field, direction: sort.direction === "asc" ? "desc" : "asc" };
  return { field, direction: "desc" };
}

export function buildGroups(rows: readonly Row[], grouped: boolean, sort: SortState | null): Group[] {
  if (!grouped) return [{ key: FLAT, rows: [...rows], open: rows.filter(isOpen).length }];
  const groups = groupBySegment(rows);
  if (sort?.field !== SEGMENT_FIELD) return groups;
  const dir = sort.direction === "desc" ? -1 : 1;
  return [...groups].sort((a, b) => {
    if (a.key === NO_SEGMENT) return 1;
    if (b.key === NO_SEGMENT) return -1;
    return a.key.localeCompare(b.key, "tr") * dir;
  });
}

const GROUPED_KEY = "tyrotrade-projects-grouped-v1";

export function readGrouped(): boolean {
  try {
    return window.localStorage.getItem(GROUPED_KEY) !== "0";
  } catch {
    return true;
  }
}

export function writeGrouped(on: boolean): void {
  try {
    window.localStorage.setItem(GROUPED_KEY, on ? "1" : "0");
  } catch {
  }
}
