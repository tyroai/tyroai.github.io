import type * as React from "react";
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import FerryBoatIcon from "@hugeicons/core-free-icons/FerryBoatIcon";
import { useNavigate } from "react-router-dom";
import { RichTooltip, useAccentOnSurface } from "@/freight/components/common/RichTooltip";
import { useBrandAccent } from "@/freight/hooks/useBrandAccent";
import type { Project } from "@/freight/lib/dataverse/entities";
import { selectVesselName } from "@/freight/lib/selectors/project";
import { vesselRoute } from "@/freight/routes";
import { cn } from "@/lib/utils";

export function PipelineCountTooltip({
  count,
  label,
  icon,
  projects,
  locale,
  t,
  children,
  className,
}: {
  count: number;
  label: string;
  icon: IconSvgElement;
  projects: Project[];
  locale: string;
  t: (key: string) => string;
  children?: React.ReactNode;
  className?: string;
}) {
  const accent = useBrandAccent();
  const accentOnSurface = useAccentOnSurface();
  const navigate = useNavigate();
  const PREVIEW_CAP = 12;
  const visible = projects.slice(0, PREVIEW_CAP);
  const remainder = projects.length - visible.length;

  const title = label.charAt(0).toLocaleUpperCase(locale) + label.slice(1);

  return (
    <RichTooltip
      icon={icon}
      title={title}
      lead={t("dash.greeting.tooltipLead")}
      side="bottom"
      align="start"
      width={360}
      delayDuration={120}
      body={
        <div className="max-h-[min(52vh,420px)] overflow-y-auto overscroll-contain border-t border-background/[0.12] py-1.5">
          {visible.map((p) => (
            <button
              key={p.projectNo}
              type="button"
              onClick={() =>
                navigate(vesselRoute(p.projectNo), {
                  state: { focusProjectNo: p.projectNo },
                })
              }
              className="flex w-full flex-col gap-1 px-4 py-1.5 text-left transition-colors hover:bg-background/10"
            >
              <span className="flex min-w-0 items-baseline gap-1.5">
                <span
                  className="shrink-0 text-[0.65625rem] tabular-nums"
                  style={{ color: accentOnSurface }}
                >
                  {p.projectNo}
                </span>
                {
}
                <span className="min-w-0 flex-1 text-[0.75rem] font-medium leading-snug text-background/90 [overflow-wrap:anywhere]">
                  {p.projectName}
                </span>
              </span>
              {
}
              {(p.segment || selectVesselName(p)) && (
                <span className="flex flex-wrap items-center gap-1.5">
                  {p.segment && (
                    <span
                      className="rounded px-1.5 py-px text-[0.625rem] font-semibold uppercase tracking-wider"
                      style={{
                        color: accentOnSurface,
                        background: "color-mix(in oklab, var(--background) 12%, transparent)",
                      }}
                    >
                      {p.segment}
                    </span>
                  )}
                  {selectVesselName(p) && (
                    <span className="inline-flex items-center gap-1 text-[0.65625rem] text-background/65">
                      <HugeiconsIcon
                        icon={FerryBoatIcon}
                        size={11}
                        strokeWidth={2}
                        className="shrink-0"
                      />
                      {selectVesselName(p)}
                    </span>
                  )}
                </span>
              )}
            </button>
          ))}
        </div>
      }
      note={
        remainder > 0
          ? `+ ${remainder} ${t("dash.greeting.moreProjects")} · ${t("dash.greeting.tooltipHint")}`
          : t("dash.greeting.tooltipHint")
      }
    >
      <button
        type="button"
        className={cn(
          "inline-flex items-baseline gap-1 rounded-md px-1 -mx-1 -my-0.5 py-0.5",
          "transition-colors cursor-default outline-none",
          "hover:bg-foreground/[0.04]",
          "focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-offset-background",
          className
        )}
        style={children ? undefined : { color: accent.solid }}
      >
        {children ?? (
          <>
            <span className="font-bold tabular-nums">{count}</span>
            <span className="font-medium">{label}</span>
          </>
        )}
      </button>
    </RichTooltip>
  );
}
