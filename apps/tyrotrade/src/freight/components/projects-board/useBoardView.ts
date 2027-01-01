import * as React from "react";
import { clearColumnOrder, readColumnOrder, writeColumnOrder } from "@/freight/lib/columnOrderStore";
import {
  boardColumns,
  COLUMN_ORDER_ID,
  isCustomOrder,
  mergeColumnOrder,
  moveColumn,
  readGrouped,
  writeGrouped,
} from "./view";

export function useBoardView() {
  const [grouped, setGroupedState] = React.useState(readGrouped);
  const [saved, setSaved] = React.useState<string[]>(() => readColumnOrder(COLUMN_ORDER_ID));
  const columns = React.useMemo(() => boardColumns(grouped, saved), [grouped, saved]);

  const setGrouped = (on: boolean) => {
    writeGrouped(on);
    setGroupedState(on);
  };
  const move = (from: number, to: number) => {
    const next = moveColumn(columns, from, to);
    if (!next) return;
    const full = mergeColumnOrder(saved, next);
    writeColumnOrder(COLUMN_ORDER_ID, full);
    setSaved(full);
  };
  const reset = () => {
    clearColumnOrder(COLUMN_ORDER_ID);
    setSaved([]);
  };
  return { grouped, setGrouped, columns, move, reset, custom: isCustomOrder(grouped, saved) };
}
