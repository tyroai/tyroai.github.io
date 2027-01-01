import * as React from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import ArrowDown01Icon from "@hugeicons/core-free-icons/ArrowDown01Icon";
import ArrowLeft01Icon from "@hugeicons/core-free-icons/ArrowLeft01Icon";
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon";
import MoreHorizontalIcon from "@hugeicons/core-free-icons/MoreHorizontalIcon";
import { MobileTotalBar } from "@/freight/components/common/MobileTotalBar";
import { useLocale } from "@/hooks/useLocale";
import { cn } from "@/lib/utils";


export interface MobileField<T> {
  field: string;
  label: string;
  align?: "left" | "right";
  render: (row: T) => React.ReactNode;
  text: (row: T) => string;
}

const PAGE_SIZE = 25;

export function MobileRecordList<T>({
  rows,
  fields,
  summaryFields,
  getKey,
  pageSize = PAGE_SIZE,
  onFieldMenu,
  onSelect,
  total,
  emptyLabel,
}: {
  rows: T[];
  fields: MobileField<T>[];
  summaryFields: string[];
  getKey: (row: T, index: number) => string;
  pageSize?: number;
  onFieldMenu?: (row: T, field: string, x: number, y: number) => void;
  onSelect?: (row: T, index: number) => void;
  total?: { label: string; value: React.ReactNode; tone?: string };
  emptyLabel: string;
}) {
  const { t } = useLocale();
  const [page, setPage] = React.useState(0);
  const [open, setOpen] = React.useState<Set<string>>(() => new Set());

  const pageCount = Math.max(1, Math.ceil(rows.length / pageSize));
  const safePage = Math.min(page, pageCount - 1);
  const start = safePage * pageSize;
  const slice = rows.slice(start, start + pageSize);

  const byField = React.useMemo(() => {
    const m = new Map<string, MobileField<T>>();
    for (const f of fields) m.set(f.field, f);
    return m;
  }, [fields]);

  const summary = summaryFields.map((f) => byField.get(f)).filter(Boolean) as MobileField<T>[];
  const lead = summary[0];
  const trail = summary.length > 1 ? summary[summary.length - 1] : undefined;
  const middle = summary.slice(1, Math.max(1, summary.length - 1));

  function toggle(key: string) {
    setOpen((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  if (rows.length === 0) {
    return <p className="px-4 py-10 text-center text-[0.78125rem] text-muted-foreground">{emptyLabel}</p>;
  }

  const pagination = (
        <div className="flex shrink-0 items-center justify-between gap-2 border-t border-border/60 bg-background/80 px-3 py-2 backdrop-blur">
          <button
            type="button"
            onClick={() => setPage((p) => Math.max(0, p - 1))}
            disabled={safePage === 0}
            aria-label={t("mob.prev")}
            className="grid size-9 place-items-center rounded-xl text-muted-foreground transition disabled:opacity-30 active:bg-accent"
          >
            <HugeiconsIcon icon={ArrowLeft01Icon} className="size-4" strokeWidth={2} />
          </button>
          <span className="text-[0.71875rem] tabular-nums text-muted-foreground">
            {t("mob.range", {
              from: start + 1,
              to: Math.min(start + pageSize, rows.length),
              total: rows.length,
            })}
          </span>
          <button
            type="button"
            onClick={() => setPage((p) => Math.min(pageCount - 1, p + 1))}
            disabled={safePage >= pageCount - 1}
            aria-label={t("mob.next")}
            className="grid size-9 place-items-center rounded-xl text-muted-foreground transition disabled:opacity-30 active:bg-accent"
          >
            <HugeiconsIcon icon={ArrowRight01Icon} className="size-4" strokeWidth={2} />
          </button>
        </div>
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {
}
      <ul className="min-h-0 flex-1 divide-y divide-border/40 overflow-y-auto overscroll-contain max-md:flex-none max-md:overflow-visible">
        {slice.map((row, i) => {
          const key = getKey(row, start + i);
          const isOpen = open.has(key);
          const secondary = middle.map((f) => f.text(row)).filter(Boolean).join(" · ");
          return (
            <li key={key}>
              <div className="flex items-start">
                <button
                  type="button"
                  onClick={() => (onSelect ? onSelect(row, start + i) : toggle(key))}
                  className="flex min-w-0 flex-1 items-start gap-3 py-3 pl-4 pr-2 text-left transition-colors active:bg-accent/60"
                >
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline gap-2">
                      <span className="min-w-0 flex-1 truncate text-[0.8125rem] font-semibold text-foreground">
                        {lead ? lead.render(row) : null}
                      </span>
                      {trail && (
                        <span className="shrink-0 text-[0.8125rem] font-semibold tabular-nums text-foreground">
                          {trail.render(row)}
                        </span>
                      )}
                    </span>
                    {secondary && (
                      <span className="mt-0.5 block truncate text-[0.71875rem] text-muted-foreground">
                        {secondary}
                      </span>
                    )}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => toggle(key)}
                  aria-expanded={isOpen}
                  aria-label={t("mob.details")}
                  className="grid size-11 shrink-0 place-items-center text-muted-foreground/50 active:bg-accent/60"
                >
                  <HugeiconsIcon
                    icon={ArrowDown01Icon}
                    className={cn("size-4 transition-transform", isOpen && "rotate-180")}
                    strokeWidth={2}
                  />
                </button>
              </div>

              {isOpen && (
                <dl className="space-y-1.5 bg-foreground/[0.025] px-4 pb-3.5 pt-1">
                  {fields.map((f) => {
                    const text = f.text(row);
                    if (!text) return null;
                    return (
                      <div key={f.field} className="flex items-start gap-3">
                        <dt className="w-[38%] shrink-0 pt-px text-[0.65625rem] uppercase leading-snug tracking-wider text-muted-foreground">
                          {f.label}
                        </dt>
                        {
}
                        <dd className="min-w-0 flex-1 text-[0.75rem] leading-snug text-foreground [overflow-wrap:anywhere]">
                          {f.render(row)}
                        </dd>
                        {onFieldMenu && (
                          <button
                            type="button"
                            aria-label={t("mob.fieldActions")}
                            onClick={(e) => {
                              e.stopPropagation();
                              const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
                              onFieldMenu(row, f.field, r.left, r.bottom);
                            }}
                            className="-my-1 grid size-7 shrink-0 place-items-center rounded-lg text-muted-foreground/50 active:bg-accent"
                          >
                            <HugeiconsIcon icon={MoreHorizontalIcon} className="size-4" strokeWidth={2} />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </dl>
              )}
            </li>
          );
        })}
      </ul>

      {
}
      {total ? (
        <MobileTotalBar label={total.label} value={total.value} tone={total.tone}>
          {pageCount > 1 && pagination}
        </MobileTotalBar>
      ) : (
        pageCount > 1 && pagination
      )}
    </div>
  );
}
