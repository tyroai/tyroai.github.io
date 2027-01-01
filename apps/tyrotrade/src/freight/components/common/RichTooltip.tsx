import * as React from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import type { IconSvgElement } from "@hugeicons/react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useBrandAccent } from "@/freight/hooks/useBrandAccent";
import { cn } from "@/lib/utils";


export interface RichTooltipRow {
  label: string;
  value: React.ReactNode;
}

export function useAccentOnSurface(): string {
  const accent = useBrandAccent();
  return `color-mix(in oklab, ${accent.solid} 50%, var(--background))`;
}

export function RichTooltip({
  icon,
  title,
  lead,
  rows,
  body,
  note,
  side = "bottom",
  align = "end",
  width = 340,
  delayDuration = 250,
  children,
}: {
  icon?: IconSvgElement;
  title: string;
  lead?: string;
  rows?: RichTooltipRow[];
  body?: React.ReactNode;
  note?: string;
  side?: "top" | "bottom" | "left" | "right";
  align?: "start" | "center" | "end";
  width?: number;
  delayDuration?: number;
  children: React.ReactNode;
}) {
  const accentOnSurface = useAccentOnSurface();

  return (
    <TooltipProvider delayDuration={delayDuration}>
      <Tooltip>
        <TooltipTrigger asChild>{children}</TooltipTrigger>
        <TooltipContent
          side={side}
          align={align}
          sideOffset={8}
          className={cn(
            "flex-col items-stretch gap-0 p-0",
            "shadow-[0_20px_48px_-16px_color-mix(in_oklab,var(--foreground)_45%,transparent)]",
          )}
          style={{ width, maxWidth: "min(92vw, 420px)" }}
        >
          <div className="flex items-start gap-2.5 px-4 pb-3 pt-3.5">
            {icon && (
              <span
                aria-hidden
                className="mt-px grid size-7 shrink-0 place-items-center rounded-lg bg-background/10"
              >
                <HugeiconsIcon
                  icon={icon}
                  size={15}
                  strokeWidth={1.9}
                  style={{ color: accentOnSurface }}
                />
              </span>
            )}
            <div className="min-w-0">
              <p className="text-[0.84375rem] font-semibold leading-tight">{title}</p>
              {lead && (
                <p className="mt-1.5 text-[0.78125rem] leading-relaxed text-background/70">
                  {lead}
                </p>
              )}
            </div>
          </div>

          {rows && rows.length > 0 && (
            <dl className="space-y-2.5 border-t border-background/[0.12] px-4 py-3">
              {rows.map((r) => (
                <div key={r.label} className="flex flex-col gap-1">
                  <dt className="text-[0.625rem] font-semibold uppercase tracking-[0.06em] text-background/45">
                    {r.label}
                  </dt>
                  <dd className="text-[0.78125rem] leading-relaxed text-background/90">
                    {r.value}
                  </dd>
                </div>
              ))}
            </dl>
          )}

          {body}

          {note && (
            <p className="border-t border-background/[0.12] px-4 py-2.5 text-[0.71875rem] leading-relaxed text-background/55">
              {note}
            </p>
          )}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
