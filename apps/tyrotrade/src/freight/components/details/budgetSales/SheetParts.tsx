import * as React from "react";
import { ChevronDown } from "@/freight/icons";
import { cn } from "@/lib/utils";
import type { Tone } from "./useBudgetSales";

export function PLStat({
  label,
  value,
  sub,
  color,
}: {
  label: string;
  value: string;
  sub?: string;
  color: string;
}) {
  return (
    <div
      className="min-w-0 rounded-xl border-l-[0.1875rem] bg-foreground/[0.025] px-2.5 py-2.5"
      style={{ borderLeftColor: color }}
    >
      <div className="text-[0.625rem] uppercase tracking-wider text-muted-foreground truncate">
        {label}
      </div>
      <div className="mt-1 text-[0.84375rem] font-semibold tabular-nums leading-tight" style={{ color }}>
        {value}
      </div>
      {sub && <div className="mt-0.5 text-[0.625rem] text-muted-foreground truncate">{sub}</div>}
    </div>
  );
}

export function SheetSection({
  title,
  color,
  children,
}: {
  title: string;
  color: string;
  children?: React.ReactNode;
}) {
  return (
    <section
      aria-label={title}
      className="rounded-xl overflow-hidden border"
      style={{ borderColor: `color-mix(in oklab, ${color} 22%, transparent)` }}
    >
      <div
        className="px-3.5 py-2.5 flex items-center gap-2"
        style={{ background: `color-mix(in oklab, ${color} 9%, transparent)` }}
      >
        <span aria-hidden className="size-2 rounded-full shrink-0" style={{ background: color }} />
        <span className="text-[0.6875rem] font-semibold uppercase tracking-wider text-foreground/80">
          {title}
        </span>
      </div>
      {children}
    </section>
  );
}

export function ExpandableRow({
  label,
  count,
  countLabel,
  value,
  sign,
  faded = false,
  disabled = false,
  loading = false,
  children,
}: {
  label: string;
  count: number;
  countLabel: string;
  value: string;
  sign: Tone;
  faded?: boolean;
  disabled?: boolean;
  loading?: boolean;
  children?: React.ReactNode;
}) {
  const [open, setOpen] = React.useState(false);
  const valueColor =
    sign === "positive"
      ? "text-pl-pos"
      : sign === "negative"
        ? "text-pl-neg"
        : "text-foreground";
  const interactionDisabled = disabled || loading;
  return (
    <div
      className={cn(
        "border-t border-border/30 first:border-t-0",
        faded && "opacity-55"
      )}
    >
      <button
        type="button"
        onClick={() => !interactionDisabled && setOpen((v) => !v)}
        disabled={interactionDisabled}
        className={cn(
          "w-full grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 px-3 py-2 text-[0.71875rem] items-baseline transition-colors text-left",
          !interactionDisabled && "hover:bg-foreground/[0.025] cursor-pointer",
          interactionDisabled && "cursor-default"
        )}
        aria-expanded={open}
        aria-busy={loading || undefined}
      >
        <div className="min-w-0 flex items-center gap-1">
          <ChevronDown
            className={cn(
              "size-3 shrink-0 text-muted-foreground transition-transform",
              open && "rotate-180",
              interactionDisabled && "opacity-40"
            )}
          />
          <div className="min-w-0 flex-1">
            <div className="font-medium text-foreground truncate">{label}</div>
            {loading ? (
              <div
                className="h-[0.75rem] w-20 rounded bg-foreground/[0.08] mt-1 overflow-hidden relative"
                aria-hidden
              >
                <span className="absolute inset-0 bg-gradient-to-r from-transparent via-foreground/10 to-transparent bg-row-shimmer" />
              </div>
            ) : (
              <div className="text-[0.625rem] text-muted-foreground/80 truncate mt-0.5">
                {count} {countLabel}
              </div>
            )}
          </div>
        </div>
        {loading ? (
          <div
            className="h-[1rem] w-24 rounded bg-foreground/[0.08] overflow-hidden relative justify-self-end"
            aria-hidden
          >
            <span className="absolute inset-0 bg-gradient-to-r from-transparent via-foreground/10 to-transparent bg-row-shimmer" />
          </div>
        ) : (
          <div
            className={cn("text-right tabular-nums font-semibold", valueColor)}
          >
            {value}
          </div>
        )}
      </button>
      {open && !loading && children && (
        <div className="bg-foreground/[0.025] px-3 pb-2.5 pt-1 border-t border-border/20">
          <div className="space-y-1">{children}</div>
        </div>
      )}
    </div>
  );
}

export function DetailLine({
  code,
  sub,
  ident,
  qty,
  total,
  sign,
  onContextMenu,
}: {
  code: string;
  sub: string;
  ident?: string;
  qty?: string;
  total: string;
  sign: "positive" | "negative";
  onContextMenu?: (e: React.MouseEvent) => void;
}) {
  const valueColor = sign === "positive" ? "text-pl-pos" : "text-pl-neg";
  return (
    <div
      onContextMenu={onContextMenu}
      className={cn(
        "grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 py-1 tabular-nums items-baseline",
        onContextMenu && "-mx-1 rounded px-1 transition-colors hover:bg-foreground/[0.03]",
      )}
    >
      <div className="min-w-0">
        {ident && (
          <div className="text-[0.65625rem] font-semibold tracking-[0.02em] text-brand truncate">
            {ident}
          </div>
        )}
        <div className="text-[0.75rem] text-foreground/90 line-clamp-2 font-medium leading-snug">
          {code}
        </div>
        {(sub || qty) && (
          <div className="text-muted-foreground/90 text-[0.6875rem] truncate mt-0.5">
            {[qty, sub].filter(Boolean).join(" · ")}
          </div>
        )}
      </div>
      <div className={cn("text-right font-semibold text-[0.75rem]", valueColor)}>{total}</div>
    </div>
  );
}
