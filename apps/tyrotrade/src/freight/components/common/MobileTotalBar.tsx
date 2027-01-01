import * as React from "react";
import { useLocale } from "@/hooks/useLocale";
import { cn } from "@/lib/utils";

export function MobileTotalBar({
  label,
  value,
  tone,
  children,
}: {
  label: string;
  value: React.ReactNode;
  tone?: string;
  children?: React.ReactNode;
}) {
  const { locale } = useLocale();
  return (
    <div className="sticky bottom-0 z-10 shrink-0 border-t border-[var(--plane-line)] bg-[var(--plane-2)]">
      <div className="flex items-center justify-between gap-2 px-4 py-2.5">
        <span
          lang={locale}
          className="min-w-0 truncate text-[0.625rem] font-bold uppercase tracking-[0.14em] text-foreground/[0.55]"
        >
          {label}
        </span>
        <span className={cn("shrink-0 text-[0.9375rem] font-bold tabular-nums text-foreground", tone)}>
          {value}
        </span>
      </div>
      {children}
    </div>
  );
}
