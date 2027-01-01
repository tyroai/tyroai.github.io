import * as React from "react";
import { useNavigate } from "react-router-dom";
import { ChevronRight } from "@/freight/icons";
import { HugeiconsIcon } from "@hugeicons/react";
import type { IconSvgElement } from "@hugeicons/react";
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  type IconBadgeTone,
} from "@/freight/components/details/AccentIconBadge";
import { useBrandAccent } from "@/freight/hooks/useBrandAccent";
import { vesselRoute } from "@/freight/routes";
import { cn } from "@/lib/utils";


export type KpiId =
  | "period"
  | "pl"
  | "quantity"
  | "expense"
  | "pipeline"
  | "currency"
  | "corridor"
  | "velocity"
  | "counterparty";


interface KpiDetailDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  subtitle?: string;
  icon?: IconSvgElement;
  iconTone?: IconBadgeTone;
  toolbar?: React.ReactNode;
  widthClass?: string;
  children?: React.ReactNode;
}

export function KpiDetailDrawer({
  open,
  onOpenChange,
  title,
  subtitle,
  icon,
  iconTone,
  toolbar,
  widthClass = "sm:max-w-[30rem]",
  children,
}: KpiDetailDrawerProps) {
  const accent = useBrandAccent();
  const tone = iconTone ?? {
    gradient: accent.gradient,
    ring: accent.ring,
    solid: accent.solid,
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className={cn(
          "w-full p-0 flex flex-col gap-0 overflow-hidden",
          widthClass,
          "bg-popover/95 backdrop-blur-2xl backdrop-saturate-150",
          "border-l border-border/60",
          "shadow-[0_30px_80px_-16px_color-mix(in_oklab,var(--foreground)_45%,transparent)]"
        )}
        aria-describedby={undefined}
      >
        {
}
        <div
          aria-hidden
          className="h-1 w-full shrink-0"
          style={{ background: tone.gradient }}
        />

        { }
        <div className="px-5 py-4 flex items-center gap-3 shrink-0 border-b border-border/40">
          {icon && (
            <span
              className="size-10 rounded-xl grid place-items-center shrink-0 shadow-sm text-white"
              style={{
                background: tone.gradient,
                boxShadow: `0 4px 12px -4px ${tone.ring}, inset 0 1px 0 0 rgba(255,255,255,0.25)`,
              }}
            >
              <HugeiconsIcon icon={icon} size={18} strokeWidth={1.75} />
            </span>
          )}
          <div className="min-w-0 flex-1">
            <SheetTitle className="text-[1rem] font-semibold tracking-tight leading-tight">
              {title}
            </SheetTitle>
            {subtitle && (
              <SheetDescription className="text-[0.75rem] text-muted-foreground leading-tight mt-0.5">
                {subtitle}
              </SheetDescription>
            )}
          </div>
        </div>

        {
}
        {toolbar}

        { }
        <ScrollArea className="flex-1 min-h-0">
          <div className="px-2 py-2">{children}</div>
        </ScrollArea>
      </SheetContent>
    </Sheet>
  );
}


export function KpiGroupHeader({
  label,
  count,
  valueChip,
  toneColor,
  icon,
}: {
  label: string;
  count: number;
  valueChip?: React.ReactNode;
  toneColor?: string;
  icon?: IconSvgElement;
}) {
  return (
    <div
      className={cn(
        "relative flex items-center gap-2 mt-3 mb-1.5 first:mt-1",
        "px-3 py-2 rounded-lg overflow-hidden",
        "bg-foreground/[0.045]",
        "border border-foreground/[0.07]"
      )}
    >
      {toneColor && (
        <span
          aria-hidden
          className="absolute inset-y-2 left-0 w-1 rounded-r-full"
          style={{ backgroundColor: toneColor }}
        />
      )}
      {icon && (
        <span
          className={cn(
            "size-6 rounded-md grid place-items-center shrink-0",
            "bg-popover/70 ring-1 ring-foreground/[0.06] text-foreground/80",
            toneColor ? "ml-1" : ""
          )}
          style={
            toneColor
              ? {
                  color: toneColor,
                  boxShadow: `inset 0 0 0 1px color-mix(in oklab, ${toneColor} 20%, transparent)`,
                }
              : undefined
          }
        >
          <HugeiconsIcon icon={icon} size={13} strokeWidth={1.85} />
        </span>
      )}
      <span className="text-[0.671875rem] font-bold uppercase tracking-[0.14em] text-foreground/85 truncate min-w-0">
        {label}
      </span>
      <span
        className={cn(
          "inline-flex items-center justify-center min-w-5 h-4 px-1.5 rounded-full shrink-0",
          "text-[0.59375rem] font-semibold tabular-nums",
          "bg-popover/85 text-foreground/75",
          "ring-1 ring-foreground/[0.08]"
        )}
      >
        {count}
      </span>
      <div className="flex-1" />
      {valueChip}
    </div>
  );
}


export function SegmentChip({ segment }: { segment: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center h-4 px-1.5 rounded-md shrink-0",
        "text-[0.59375rem] font-semibold uppercase tracking-wide",
        "text-foreground/75 bg-foreground/[0.06]",
        "border border-foreground/10"
      )}
    >
      {segment}
    </span>
  );
}

export function KpiProjectRow({
  projectNo,
  projectName,
  segment,
  vesselName,
  metric,
  metricColor,
  onClose,
}: {
  projectNo: string;
  projectName?: string;
  segment?: string;
  vesselName?: string;
  metric?: string;
  metricColor?: string;
  onClose: () => void;
}) {
  const navigate = useNavigate();
  const hasSubLine = Boolean(segment) || Boolean(vesselName);
  return (
    <button
      type="button"
      onClick={() => {
        onClose();
        navigate(vesselRoute(projectNo), {
          state: { focusProjectNo: projectNo },
        });
      }}
      className={cn(
        "w-full grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3",
        "rounded-xl px-3 py-2.5 text-left",
        "hover:bg-foreground/[0.04] transition-colors group"
      )}
    >
      <div className="min-w-0 flex flex-col gap-1">
        { }
        <div className="flex items-baseline gap-1.5 min-w-0">
          <span className="text-[0.6875rem] tabular-nums text-foreground/65 shrink-0">
            {projectNo}
          </span>
          {projectName && (
            <span className="text-[0.78125rem] font-semibold text-foreground truncate leading-tight">
              {projectName}
            </span>
          )}
        </div>
        { }
        {hasSubLine && (
          <div className="flex items-center gap-1.5 min-w-0">
            {segment && <SegmentChip segment={segment} />}
            {vesselName && (
              <span className="text-[0.65625rem] text-muted-foreground truncate min-w-0">
                <span aria-hidden className="mr-0.5">
                  ⚓
                </span>
                {vesselName}
              </span>
            )}
          </div>
        )}
      </div>
      <div className="flex items-center gap-1.5 shrink-0">
        {metric && (
          <span
            className="text-[0.78125rem] font-bold tabular-nums"
            style={metricColor ? { color: metricColor } : undefined}
          >
            {metric}
          </span>
        )}
        <ChevronRight className="size-3.5 text-muted-foreground/60 group-hover:text-muted-foreground transition-colors" />
      </div>
    </button>
  );
}

export function KpiEmptyState({ message }: { message: string }) {
  return (
    <div className="text-center text-[0.75rem] text-muted-foreground/70 py-8 px-4">
      {message}
    </div>
  );
}
