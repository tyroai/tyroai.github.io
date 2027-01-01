import * as React from "react";
import { ArrowRight, Route, Ship } from "@/freight/icons";
import { HugeiconsIcon } from "@hugeicons/react";
import PencilEdit02Icon from "@hugeicons/core-free-icons/PencilEdit02Icon";
import Robot01Icon from "@hugeicons/core-free-icons/Robot01Icon";
import { cn } from "@/lib/utils";
import { type Project } from "@/freight/lib/dataverse/entities";
import { useBrandAccent } from "@/freight/hooks/useBrandAccent";
import { useLocale } from "@/hooks/useLocale";
import { TYRO_CHAT_TONE } from "@/freight/components/layout/TyroChatButton";
import { prefetchProjectExpenseLines } from "@/freight/hooks/useProjectExpenseLines";

const PREFETCH_INTENT_MS = 180;

interface ProjectCardProps {
  project: Project;
  selected: boolean;
  onClick: (project: Project) => void;
  onQuickAsk?: (e: React.MouseEvent, project: Project) => void;
  onContextMenu?: (e: React.MouseEvent, project: Project) => void;
}


function statusTone(token: string) {
  return {
    dot: token,
    ring: `color-mix(in oklab, ${token} 25%, transparent)`,
    label: `color-mix(in oklab, ${token} 70%, var(--foreground))`,
  };
}

const STATUS_TONE: Record<
  string,
  { dot: string; ring: string; label: string }
> = {
  Commenced: statusTone("var(--status-commenced)"),
  Completed: statusTone("var(--status-completed)"),
  Open: statusTone("var(--status-nominated)"),
  Closed: statusTone("var(--status-closed)"),
  Nominated: statusTone("var(--status-nominated)"),
  "To Be Nominated": statusTone("var(--status-tbn)"),
  Cancelled: statusTone("var(--status-cancelled)"),
};

const FALLBACK_TONE = statusTone("var(--status-tbn)");

export const ProjectCard = React.memo(function ProjectCard({ project, selected, onClick, onQuickAsk, onContextMenu }: ProjectCardProps) {
  const accent = useBrandAccent();
  const { t } = useLocale();
  const status = project.vesselPlan?.vesselStatus ?? project.status;
  const tone = STATUS_TONE[status] ?? FALLBACK_TONE;
  const lp = project.vesselPlan?.loadingPort.name;
  const dp = project.vesselPlan?.dischargePort.name;
  const rawVessel = project.vesselPlan?.vesselName ?? "";
  const vesselName =
    rawVessel && rawVessel !== "—" && !/^\d[\d\s,.]*$/.test(rawVessel.trim())
      ? rawVessel
      : null;

  const prefetchTimer = React.useRef<ReturnType<typeof setTimeout> | null>(
    null
  );
  const startPrefetch = React.useCallback(() => {
    prefetchTimer.current = setTimeout(
      () => prefetchProjectExpenseLines(project.projectNo),
      PREFETCH_INTENT_MS
    );
  }, [project.projectNo]);
  const cancelPrefetch = React.useCallback(() => {
    if (prefetchTimer.current) {
      clearTimeout(prefetchTimer.current);
      prefetchTimer.current = null;
    }
  }, []);
  React.useEffect(() => cancelPrefetch, [cancelPrefetch]);

  return (
    <div
      className="relative group"
      onMouseEnter={startPrefetch}
      onMouseLeave={cancelPrefetch}
      onContextMenu={
        onContextMenu
          ? (e) => {
              e.preventDefault();
              onContextMenu(e, project);
            }
          : undefined
      }
    >
    {
}
    {onContextMenu && (
      <button
        type="button"
        aria-label={t("proj.card.actions")}
        onClick={(e) => {
          e.stopPropagation();
          onContextMenu(e, project);
        }}
        className="absolute right-1.5 top-1.5 z-[2] grid size-8 place-items-center rounded-lg text-muted-foreground/60 active:bg-accent [@media(hover:hover)]:hidden"
      >
        <HugeiconsIcon icon={PencilEdit02Icon} className="size-4" strokeWidth={2} />
      </button>
    )}
    <button
      type="button"
      onClick={() => onClick(project)}
      onFocus={() => prefetchProjectExpenseLines(project.projectNo)}
      aria-current={selected ? "true" : undefined}
      className={cn(
        "group relative w-full min-w-0 max-w-full text-left rounded-xl px-3 py-2.5 transition-colors overflow-hidden",
        "border outline-none focus-visible:ring-2 focus-visible:ring-ring/60",
        selected
          ? "border-transparent"
          : "bg-card/40 border-border/60 hover:bg-card/70 hover:border-border"
      )}
      style={
        selected
          ? {
              boxShadow: `inset 0 0 0 1px ${accent.ring}`,
              backgroundColor: accent.tint,
            }
          : undefined
      }
    >
      {
}
      {selected && (
        <>
          <span
            aria-hidden
            className="absolute inset-y-0 left-0 w-7 pointer-events-none"
            style={{
              background: `linear-gradient(90deg, ${accent.tint}, transparent)`,
            }}
          />
          <span
            aria-hidden
            className="absolute inset-y-0 left-0 w-[0.1875rem] pointer-events-none"
            style={{ background: accent.gradient }}
          />
        </>
      )}

      {
}
      <div className="relative flex items-center gap-1.5 min-w-0">
        <span
          className="size-2 rounded-full shrink-0"
          style={{ backgroundColor: tone.dot, boxShadow: `0 0 0 2px ${tone.ring}` }}
          aria-hidden
        />
        <span
          lang="en"
          className="font-semibold uppercase tracking-wide text-[0.65625rem] truncate min-w-0"
          style={{ color: tone.label }}
        >
          {status}
        </span>
      </div>

      { }
      <div className="relative mt-1 flex items-center gap-1.5 min-w-0 text-[0.71875rem]">
        <span className="text-muted-foreground tracking-tight truncate min-w-0">
          {project.projectNo}
        </span>
        {project.segment && (
          <>
            <span className="text-muted-foreground shrink-0">·</span>
            <span className="text-muted-foreground truncate min-w-0">
              {project.segment}
            </span>
          </>
        )}
      </div>

      {
}
      <h3 className="relative text-[0.78125rem] font-semibold leading-snug mt-1.5 break-words">
        {project.projectName}
      </h3>

      { }
      <div className="relative mt-1.5 flex items-center gap-1.5 min-w-0 text-[0.71875rem] text-muted-foreground">
        <Route
          className="size-3 shrink-0 opacity-60 text-muted-foreground"
          strokeWidth={2}
          aria-hidden
        />
        <span className="truncate min-w-0">{lp}</span>
        <ArrowRight className="size-3 shrink-0 opacity-50" />
        <span className="truncate min-w-0">{dp}</span>
        {
}
        {!vesselName && <span className="ml-auto size-6 shrink-0" aria-hidden />}
      </div>

      {
}
      {vesselName && (
        <div className="relative mt-1 flex items-center gap-1.5 min-w-0 text-[0.71875rem] text-muted-foreground">
          <Ship
            className="size-3 shrink-0 opacity-60 text-muted-foreground"
            strokeWidth={2}
            aria-hidden
          />
          {
}
          <span className="truncate min-w-0 font-bold text-foreground/70">
            {vesselName}
          </span>
          {
}
          <span className="ml-auto size-6 shrink-0" aria-hidden />
        </div>
      )}

    </button>

    {onQuickAsk && (
      <button
        type="button"
        onClick={(e) => { e.stopPropagation(); onQuickAsk(e, project); }}
        aria-label={t("proj.card.askInChat")}
        className="absolute bottom-2 right-2 size-6 rounded-lg grid place-items-center text-white shadow-md transition-transform [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100"
        style={{
          background: TYRO_CHAT_TONE.gradient,
          boxShadow: `0 3px 8px -2px ${TYRO_CHAT_TONE.ring}`,
        }}
      >
        <HugeiconsIcon icon={Robot01Icon} size={12} strokeWidth={2} />
      </button>
    )}
    </div>
  );
})
