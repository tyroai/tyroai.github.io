import * as React from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import ArrowDown01Icon from "@hugeicons/core-free-icons/ArrowDown01Icon";
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon";
import ArrowUp01Icon from "@hugeicons/core-free-icons/ArrowUp01Icon";
import { StatusPill } from "@/freight/components/data-management/StatusPill";
import type { SortState } from "@/freight/components/data-management/EntityRowsTable";
import { cellText } from "@/freight/lib/dataverse/cellFormat";
import { getFieldLabel } from "@/freight/lib/dataverse/fieldLabels";
import { BOARD_COLUMNS, projId, statusLabel, stepSelection, type PageGroup } from "./model";
import { usePjsLocale } from "./strings";
import { segmentName } from "./tone";

const NO_NUMBERS: ReadonlySet<string> = new Set();

/**
 * Segmente göre gruplu proje tablosunun bir sayfası. Grup başlığı açılıp kapanır; sayfa sınırını
 * aşan grubun başlığı "devam" diye tekrarlanır. Kolon başlığı sıralar (sıra grup içinde geçerli).
 * Seçim varken ↑ ↓ sıradaki projeyi seçer (sayfa sınırını da geçer), animasyonsuz: sık yapılan iş.
 */
export function GroupedTable({
  page,
  order,
  tones,
  collapsed,
  onToggle,
  selectedId,
  onSelect,
  sort,
  onSort,
}: {
  page: readonly PageGroup[];
  /** Klavyenin gezdiği sıra: bütün sayfalardaki açık grupların satırları. */
  order: readonly string[];
  tones: ReadonlyMap<string, string>;
  collapsed: ReadonlySet<string>;
  onToggle: (key: string) => void;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  sort: SortState | null;
  onSort: (next: SortState) => void;
}) {
  const { t, locale } = usePjsLocale();
  const box = React.useRef<HTMLDivElement>(null);

  // Klavyeyle seçilen satır görünür alana gelir; fareyle seçilen zaten görünürdür.
  React.useEffect(() => {
    if (!selectedId) return;
    const row = box.current?.querySelector<HTMLElement>(`tr[data-id="${CSS.escape(selectedId)}"]`);
    row?.scrollIntoView({ block: "nearest" });
  }, [selectedId]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    // Seçim yokken ↓ ilk satırı açar: tablo klavyeyle de başlatılabilsin (yalnız fareyle değil).
    const next = selectedId ? stepSelection(order, selectedId, e.key === "ArrowDown" ? 1 : -1) : order[0];
    if (next && next !== selectedId) onSelect(next);
  };

  const sortBy = (field: string) =>
    onSort({ field, direction: sort?.field === field && sort.direction === "asc" ? "desc" : "asc" });

  return (
    <div className="pjs-scroll" ref={box} tabIndex={0} onKeyDown={onKeyDown} role="region" aria-label={t("dm.table.keyboardHint")}>
      <table className="pjs-table">
        <thead>
          <tr>
            {BOARD_COLUMNS.map((f) => {
              const label = getFieldLabel(f, locale);
              const on = sort?.field === f;
              return (
                <th key={f} scope="col" aria-sort={on ? (sort.direction === "asc" ? "ascending" : "descending") : undefined}>
                  <button type="button" onClick={() => sortBy(f)} title={t("pjs.sort", { col: label })}>
                    {label}
                    {on && <HugeiconsIcon icon={sort.direction === "asc" ? ArrowUp01Icon : ArrowDown01Icon} size={12} strokeWidth={2} aria-hidden />}
                  </button>
                </th>
              );
            })}
          </tr>
        </thead>
        {page.map(({ group: g, rows, continued }) => {
          const open = !collapsed.has(g.key);
          return (
            <tbody key={`${g.key || "∅"}${continued ? ":c" : ""}`}>
              <tr data-l="group">
                <td colSpan={BOARD_COLUMNS.length}>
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
              {open &&
                rows.map((r) => {
                  const id = projId(r);
                  const on = id === selectedId;
                  return (
                    <tr key={id} data-row="" data-id={id} aria-selected={on} onClick={() => onSelect(on ? null : id)}>
                      {BOARD_COLUMNS.map((f) => {
                        if (f === "mserp_status") {
                          const s = statusLabel(r);
                          return <td key={f}>{s ? <StatusPill label={s} /> : null}</td>;
                        }
                        const text = cellText(r, f, NO_NUMBERS);
                        const cls = f === "mserp_projid" ? "no" : f === "mserp_projname" ? "nm" : text ? undefined : "mut";
                        return (
                          <td key={f} className={cls} title={f === "mserp_projname" ? text : undefined}>
                            {text || "—"}
                          </td>
                        );
                      })}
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
