import * as React from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import Cancel01Icon from "@hugeicons/core-free-icons/Cancel01Icon";
import Search01Icon from "@hugeicons/core-free-icons/Search01Icon";
import Sorting01Icon from "@hugeicons/core-free-icons/Sorting01Icon";
import Sorting02Icon from "@hugeicons/core-free-icons/Sorting02Icon";
import { useBrandAccent } from "@/freight/hooks/useBrandAccent";
import { useLocale } from "@/hooks/useLocale";
import { cn } from "@/lib/utils";


export interface KpiSortSpec {
  value: "default" | "reverse";
  onChange: (next: "default" | "reverse") => void;
  defaultLabel: string;
  reverseLabel: string;
}

interface KpiDrawerToolbarProps {
  query: string;
  onQueryChange: (q: string) => void;
  resultCount: number;
  totalCount: number;
  sort?: KpiSortSpec;
  segmentSlot?: React.ReactNode;
  placeholder?: string;
  className?: string;
}

export function KpiDrawerToolbar({
  query,
  onQueryChange,
  resultCount,
  totalCount,
  sort,
  segmentSlot,
  placeholder,
  className,
}: KpiDrawerToolbarProps) {
  const accent = useBrandAccent();
  const { t } = useLocale();
  const isReversed = sort?.value === "reverse";
  const resolvedPlaceholder = placeholder ?? t("dash.toolbar.searchPlaceholder");
  return (
    <div
      className={cn(
        "shrink-0 z-10 sticky top-0",
        "px-3 py-2.5 border-b border-border/40",
        "bg-popover/85 backdrop-blur-xl backdrop-saturate-150",
        className
      )}
    >
      <div className="flex items-center gap-2">
        {segmentSlot}

        { }
        <div className="relative flex-1 min-w-0">
          <HugeiconsIcon
            icon={Search01Icon}
            size={14}
            strokeWidth={2.25}
            className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none z-[1]"
            style={{ color: accent.solid }}
          />
          <input
            type="text"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder={resolvedPlaceholder}
            aria-label={t("dash.toolbar.searchAria")}
            className={cn(
              "w-full h-8 pointer-coarse:h-10 pl-8 pr-7 rounded-full text-[0.78125rem] outline-none",
              "bg-background/70",
              "ring-1 ring-foreground/15 hover:ring-foreground/30 focus:ring-2 focus:ring-ring",
              "placeholder:text-muted-foreground/70 transition-shadow"
            )}
            style={{
              boxShadow:
                "inset 0 1px 0 0 var(--spec-highlight), 0 2px 6px -3px color-mix(in oklab, var(--foreground) 16%, transparent)",
            }}
          />
          {query && (
            <button
              type="button"
              onClick={() => onQueryChange("")}
              aria-label={t("dash.toolbar.clearSearch")}
              className="absolute right-2 top-1/2 -translate-y-1/2 size-5 grid place-items-center rounded-md text-muted-foreground hover:text-foreground hover:bg-foreground/[0.06] z-[1]"
            >
              <HugeiconsIcon icon={Cancel01Icon} size={11} strokeWidth={2.5} />
            </button>
          )}
        </div>

        { }
        {sort && (
          <button
            type="button"
            onClick={() =>
              sort.onChange(isReversed ? "default" : "reverse")
            }
            aria-label={isReversed ? sort.defaultLabel : sort.reverseLabel}
            title={isReversed ? sort.reverseLabel : sort.defaultLabel}
            className={cn(
              "size-8 pointer-coarse:size-10 rounded-full grid place-items-center shrink-0 transition-[color,background-color,border-color,box-shadow,opacity,scale]",
              "",
              isReversed
                ? "text-white shadow-sm"
                : "text-foreground/75 bg-foreground/[0.04] hover:bg-foreground/[0.08] border border-foreground/10"
            )}
            style={
              isReversed
                ? {
                    background: accent.gradient,
                    boxShadow: `0 4px 12px -4px ${accent.ring}, inset 0 1px 0 0 rgba(255,255,255,0.25)`,
                  }
                : undefined
            }
          >
            <HugeiconsIcon
              icon={isReversed ? Sorting02Icon : Sorting01Icon}
              size={14}
              strokeWidth={2}
            />
          </button>
        )}
      </div>

      { }
      <div className="flex items-center justify-between mt-1.5 px-1">
        <span className="text-[0.65625rem] text-muted-foreground/85 truncate">
          {sort
            ? isReversed
              ? sort.reverseLabel
              : sort.defaultLabel
            : t("dash.toolbar.naturalOrder")}
        </span>
        <span className="text-[0.65625rem] tabular-nums font-semibold text-foreground/75 shrink-0">
          <span className="text-foreground">{resultCount}</span>
          <span className="text-muted-foreground/70"> / {totalCount}</span>
        </span>
      </div>
    </div>
  );
}
