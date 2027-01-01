import * as React from "react";
import { useResolvedBrandAccent } from "@/freight/hooks/useBrandAccent";
import { cn } from "@/lib/utils";

export function Segmented({
  options,
  value,
  onChange,
  className,
  itemProps,
  itemClassName,
}: {
  options: { value: string; label: string }[];
  value: string;
  onChange: (v: string) => void;
  className?: string;
  itemClassName?: string;
  itemProps?: (value: string, active: boolean) => React.ButtonHTMLAttributes<HTMLButtonElement>;
}) {
  const accent = useResolvedBrandAccent();
  return (
    <div className={cn("inline-flex items-center gap-0.5 rounded-lg bg-foreground/[0.05] p-0.5", className)}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            onClick={() => onChange(o.value)}
            className={cn(
              "rounded-[0.375rem] px-2.5 h-6 text-[0.6875rem] font-semibold transition-colors",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40",
              active
                ? "bg-background shadow-sm"
                : "text-muted-foreground hover:text-foreground",
              itemClassName,
            )}
            style={active ? { color: accent.solid } : undefined}
            {...itemProps?.(o.value, active)}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
