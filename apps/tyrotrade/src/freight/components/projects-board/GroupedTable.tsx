import * as React from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import ArrowDown01Icon from "@hugeicons/core-free-icons/ArrowDown01Icon";
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon";
import ArrowUp01Icon from "@hugeicons/core-free-icons/ArrowUp01Icon";
import { StatusPill } from "@/freight/components/data-management/StatusPill";
import type { SortState } from "@/freight/components/data-management/EntityRowsTable";
import { useColumnDrag } from "@/freight/hooks/useColumnDrag";
import { cellText } from "@/freight/lib/dataverse/cellFormat";
import { getFieldLabel } from "@/freight/lib/dataverse/fieldLabels";
import { projId, segmentOf, statusLabel, stepSelection, type PageGroup, type Row } from "./model";
import { usePjsLocale } from "./strings";
import { segmentName } from "./tone";
import { KEEP_COLUMNS, SEGMENT_FIELD, nextSort } from "./view";

const NO_NUMBERS: ReadonlySet<string> = new Set();

export function GroupedTable({
  page,
  columns,
  flat,
  order,
  tones,
  collapsed,
  onToggle,
  selectedId,
  onSelect,
  sort,
  onSort,
  onMove,
}: {
  page: readonly PageGroup[];
  columns: readonly string[];
  flat: boolean;
  order: readonly string[];
  tones: ReadonlyMap<string, string>;
  collapsed: ReadonlySet<string>;
  onToggle: (key: string) => void;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  sort: SortState | null;
  onSort: (next: SortState) => void;
  onMove: (from: number, to: number) => void;
}) {
  const { t, locale } = usePjsLocale();
  const box = React.useRef<HTMLDivElement>(null);
  const drag = useColumnDrag(onMove);

  React.useEffect(() => {
    if (!selectedId) return;
    const row = box.current?.querySelector<HTMLElement>(`tr[data-id="${CSS.escape(selectedId)}"]`);
    row?.scrollIntoView({ block: "nearest" });
  }, [selectedId]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    const next = selectedId ? stepSelection(order, selectedId, e.key === "ArrowDown" ? 1 : -1) : order[0];
    if (next && next !== selectedId) onSelect(next);
  };

  const cell = (r: Row, f: string) => {
    const keep = KEEP_COLUMNS.has(f) ? "" : undefined;
    if (f === "mserp_status") {
      const s = statusLabel(r);
      return <td key={f} data-k={keep}>{s ? <StatusPill label={s} /> : null}</td>;
    }
    if (f === SEGMENT_FIELD) {
      const seg = segmentOf(r);
      return (
        <td key={f} className={seg ? "sg" : "sg mut"}>
          <span className="pjs-dot" style={{ background: tones.get(seg) ?? "var(--pjs-t5)" }} aria-hidden="true" />
          {segmentName(seg, t)}
        </td>
      );
    }
    const text = cellText(r, f, NO_NUMBERS);
    const cls = f === "mserp_projid" ? "no" : f === "mserp_projname" ? "nm" : text ? undefined : "mut";
    return (
      <td key={f} data-k={keep} className={cls} title={f === "mserp_projname" ? text : undefined}>
        {text || "—"}
      </td>
    );
  };

  return (
    <div className="pjs-scroll" ref={box} tabIndex={0} onKeyDown={onKeyDown} role="region" aria-label={t("dm.table.keyboardHint")}>
      <table className="pjs-table">
        <thead>
          <tr>
            {columns.map((f, i) => {
              const label = getFieldLabel(f, locale);
              const on = sort?.field === f;
              return (
                <th
                  key={f}
                  scope="col"
                  data-k={KEEP_COLUMNS.has(f) ? "" : undefined}
                  data-drag={drag.dragIndex === i ? "" : undefined}
                  data-drop={drag.dropSide(i) ?? undefined}
                  aria-sort={on ? (sort.direction === "asc" ? "ascending" : "descending") : undefined}
                  {...drag.headerProps(i)}
                >
                  <button
                    type="button"
                    onClick={() => {
                      if (!drag.takeClick()) onSort(nextSort(sort, f));
                    }}
                    title={`${t("pjs.sort", { col: label })}\n${t("dm.col.reorderHint")}`}
                  >
                    {label}
                    {on && <HugeiconsIcon icon={sort.direction === "asc" ? ArrowUp01Icon : ArrowDown01Icon} size={12} strokeWidth={2} aria-hidden />}
                  </button>
                </th>
              );
            })}
          </tr>
        </thead>
        {page.map(({ group: g, rows, continued }) => {
          const open = flat || !collapsed.has(g.key);
          return (
            <tbody key={`${g.key || "∅"}${continued ? ":c" : ""}`}>
              {!flat && (
                <tr data-l="group">
                  <td colSpan={columns.length}>
                    <button type="button" className="pjs-group" aria-expanded={open} onClick={() => onToggle(g.key)}>
                      <span className="chev" aria-hidden="true">
                        <HugeiconsIcon icon={ArrowRight01Icon} size={14} strokeWidth={2} />
                      </span>
                      <span className="pjs-dot" style={{ background: tones.get(g.key) ?? "var(--pjs-t5)" }} aria-hidden="true" />
                      {segmentName(g.key, t)}
                      {continued && <span className="cont">{t("pjs.group.cont")}</span>}
                      <span className="meta">{t("pjs.group.count", { n: g.rows.length, open: g.open })}</span>
                    </button>
                  </td>
                </tr>
              )}
              {open &&
                rows.map((r) => {
                  const id = projId(r);
                  const on = id === selectedId;
                  return (
                    <tr key={id} data-row="" data-id={id} aria-selected={on} onClick={() => onSelect(on ? null : id)}>
                      {columns.map((f) => cell(r, f))}
                    </tr>
                  );
                })}
            </tbody>
          );
        })}
      </table>
    </div>
  );
}
