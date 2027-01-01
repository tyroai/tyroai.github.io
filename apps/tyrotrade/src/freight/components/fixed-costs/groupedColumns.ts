import * as React from "react";

export interface GroupedColumn {
  field: string;
  labelKey: string;
  width: number;
  align?: "right";
}

export interface GroupSort {
  field: string;
  direction: "asc" | "desc";
}


export function readGroupedOrder(key: string): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

export function writeGroupedOrder(key: string, fields: string[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(fields));
  } catch {
  }
}

export function clearGroupedOrder(key: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(key);
  } catch {
  }
}

export function applyGroupedOrder<T extends { field: string }>(
  defaults: readonly T[],
  saved: readonly string[],
): T[] {
  if (saved.length === 0) return [...defaults];
  const byField = new Map(defaults.map((c) => [c.field, c]));
  const ordered: T[] = [];
  for (const field of saved) {
    const col = byField.get(field);
    if (col) {
      ordered.push(col);
      byField.delete(field);
    }
  }
  for (const col of defaults) if (byField.has(col.field)) ordered.push(col);
  return ordered;
}

export function isDefaultGroupedOrder(
  defaults: readonly { field: string }[],
  current: readonly { field: string }[],
): boolean {
  return (
    defaults.length === current.length &&
    defaults.every((c, i) => c.field === current[i].field)
  );
}


export function useGroupedHeader({
  columns,
  onReorder,
  sort,
  onSortChange,
  numericFields,
}: {
  columns: readonly GroupedColumn[];
  onReorder: (fields: string[]) => void;
  sort: GroupSort;
  onSortChange: (next: GroupSort) => void;
  numericFields: ReadonlySet<string>;
}) {
  const [dragIndex, setDragIndex] = React.useState<number | null>(null);
  const [overIndex, setOverIndex] = React.useState<number | null>(null);
  const suppressClickRef = React.useRef(false);

  const move = React.useCallback(
    (from: number, to: number) => {
      if (to < 0 || to >= columns.length || from === to) return;
      const fields = columns.map((c) => c.field);
      const [moved] = fields.splice(from, 1);
      fields.splice(to, 0, moved);
      onReorder(fields);
    },
    [columns, onReorder],
  );

  const dragPropsFor = React.useCallback(
    (index: number) => ({
      draggable: true,
      onDragStart: (e: React.DragEvent) => {
        setDragIndex(index);
        e.dataTransfer.effectAllowed = "move";
        e.dataTransfer.setData("text/plain", String(index));
      },
      onDragOver: (e: React.DragEvent) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = "move";
        if (overIndex !== index) setOverIndex(index);
      },
      onDrop: (e: React.DragEvent) => {
        e.preventDefault();
        if (dragIndex !== null) move(dragIndex, index);
        suppressClickRef.current = true;
        setDragIndex(null);
        setOverIndex(null);
      },
      onDragEnd: () => {
        suppressClickRef.current = true;
        setDragIndex(null);
        setOverIndex(null);
      },
      onPointerDown: () => {
        suppressClickRef.current = false;
      },
    }),
    [dragIndex, overIndex, move],
  );

  const keyDownFor = React.useCallback(
    (e: React.KeyboardEvent, index: number) => {
      if (!e.altKey) return;
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        move(index, index - 1);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        move(index, index + 1);
      }
    },
    [move],
  );

  const handleSort = React.useCallback(
    (field: string) => {
      if (suppressClickRef.current) {
        suppressClickRef.current = false;
        return;
      }
      if (sort.field === field) {
        onSortChange({ field, direction: sort.direction === "asc" ? "desc" : "asc" });
      } else {
        onSortChange({ field, direction: numericFields.has(field) ? "desc" : "asc" });
      }
    },
    [sort, onSortChange, numericFields],
  );

  const dropEdgeClass = React.useCallback(
    (index: number): string | false => {
      const isTarget = overIndex === index && dragIndex !== null && dragIndex !== index;
      if (!isTarget) return false;
      return dragIndex! < index
        ? "shadow-[inset_-2px_0_0_0_var(--brand-via)]"
        : "shadow-[inset_2px_0_0_0_var(--brand-via)]";
    },
    [dragIndex, overIndex],
  );

  return { dragIndex, dragPropsFor, keyDownFor, handleSort, dropEdgeClass };
}


export function sortSiblings<T>(
  items: readonly T[],
  getValue: (item: T) => number | string | null,
  direction: "asc" | "desc",
  locale: string,
): T[] {
  const dir = direction === "asc" ? 1 : -1;
  return [...items].sort((a, b) => {
    const va = getValue(a);
    const vb = getValue(b);
    if (va === null && vb === null) return 0;
    if (va === null) return 1;
    if (vb === null) return -1;
    if (typeof va === "number" && typeof vb === "number") return (va - vb) * dir;
    return String(va).localeCompare(String(vb), locale) * dir;
  });
}
