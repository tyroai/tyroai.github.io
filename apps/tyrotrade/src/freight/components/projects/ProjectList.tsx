import * as React from "react";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { motion } from "motion/react";
import { Layers } from "@/freight/icons";
import { HugeiconsIcon } from "@hugeicons/react";
import Cancel01Icon from "@hugeicons/core-free-icons/Cancel01Icon";
import Copy01Icon from "@hugeicons/core-free-icons/Copy01Icon";
import Edit02Icon from "@hugeicons/core-free-icons/Edit02Icon";
import RefreshIcon from "@hugeicons/core-free-icons/RefreshIcon";
import Robot01Icon from "@hugeicons/core-free-icons/Robot01Icon";
import Search01Icon from "@hugeicons/core-free-icons/Search01Icon";
import { GlassPanel } from "@/freight/components/glass/GlassPanel";
import { MirrorFreshness } from "@/freight/components/common/MirrorFreshness";
import { ProjectCard } from "./ProjectCard";
import { ProjectQuickAsk } from "./ProjectQuickAsk";
import { ProjectEditDialog } from "@/freight/components/projects/ProjectEditDialog";
import { refreshProject } from "@/freight/lib/dataverse/refreshProject";
import { startRefreshToast } from "@/lib/refreshToast";
import { CellContextMenu } from "@/freight/components/common/CellContextMenu";
import { TYRO_CHAT_TONE } from "@/freight/components/layout/TyroChatButton";
import type { Project } from "@/freight/lib/dataverse/entities";
import { useBrandAccent } from "@/freight/hooks/useBrandAccent";
import { useLocale } from "@/hooks/useLocale";
import { useAccess } from "@/hooks/useAccess";
import { can, PERMISSIONS } from "@/access";
import { cn } from "@/lib/utils";

const TOGGLE_TRANSITION = { duration: 0.22, ease: [0.22, 1, 0.36, 1] as const };

interface ProjectListProps {
  projects: Project[];
  totalCount?: number;
  selectedId: string | null;
  onSelect: (id: string) => void;
  filterTrigger?: React.ReactNode;
  segmentTrigger?: React.ReactNode;
  segmentSelectedCount?: number;
}

export function ProjectList({
  projects,
  totalCount,
  selectedId,
  onSelect,
  filterTrigger,
  segmentTrigger,
  segmentSelectedCount,
}: ProjectListProps) {
  const accent = useBrandAccent();
  const { t } = useLocale();
  const phone = useMediaQuery("(max-width: 639.98px)");
  const [query, setQuery] = React.useState("");
  const [activeField, setActiveField] = React.useState<"search" | "segment">(
    "segment"
  );
  const searchRef = React.useRef<HTMLInputElement>(null);
  React.useEffect(() => {
    if (activeField === "search") searchRef.current?.focus();
  }, [activeField]);
  const [menu, setMenu] = React.useState<{
    project: Project;
    x: number;
    y: number;
  } | null>(null);
  const [editingNo, setEditingNo] = React.useState<string | null>(null);
  const access = useAccess();
  const canEdit = can(access, PERMISSIONS.VESSELS_EDIT);
  const editing =
    canEdit && editingNo
      ? (projects.find((p) => p.projectNo === editingNo) ?? null)
      : null;
  const [quickAsk, setQuickAsk] = React.useState<{
    project: Project;
    x: number;
    y: number;
  } | null>(null);

  const haystacks = React.useMemo(
    () =>
      projects.map((p) =>
        [
          p.projectNo,
          p.projectName,
          p.projectGroup,
          p.vesselPlan?.vesselName,
          p.vesselPlan?.loadingPort.name,
          p.vesselPlan?.dischargePort.name,
          p.vesselPlan?.supplier,
          p.vesselPlan?.buyer,
          p.segment,
          ...p.lines.map((l) => l.productName),
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase(),
      ),
    [projects],
  );

  const deferredQuery = React.useDeferredValue(query);

  const visible = React.useMemo(() => {
    const q = deferredQuery.trim().toLowerCase();
    if (!q) return projects;
    return projects.filter((_, i) => haystacks[i].includes(q));
  }, [projects, haystacks, deferredQuery]);

  const total = totalCount ?? projects.length;

  const searchInput = (
    <div className="relative w-full min-w-0">
      <HugeiconsIcon
        icon={Search01Icon}
        size={16}
        strokeWidth={2.25}
        className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none z-[1]"
        style={{ color: accent.solid }}
      />
      <input
        ref={searchRef}
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={t(phone ? "proj.list.searchShort" : "proj.list.searchPlaceholder")}
        aria-label={t("proj.list.searchPlaceholder")}
        className={cn(
          "w-full h-9 pl-10 pr-7 rounded-full text-[0.875rem] outline-none",
          "bg-[color-mix(in_oklab,var(--card)_70%,transparent)] backdrop-blur-xl backdrop-saturate-150",
          "ring-1 ring-foreground/15 hover:ring-foreground/30 focus:ring-2 focus:ring-ring",
          "placeholder:text-muted-foreground/70 transition-shadow"
        )}
        style={{
          boxShadow:
            "0 4px 12px -4px color-mix(in oklab, var(--foreground) 18%, transparent), inset 0 1px 0 0 var(--spec-highlight)",
        }}
      />
      {query && (
        <button
          type="button"
          onClick={() => setQuery("")}
          aria-label={t("proj.list.clearSearch")}
          className="absolute right-2 top-1/2 -translate-y-1/2 size-5 grid place-items-center rounded-md text-muted-foreground hover:text-foreground hover:bg-foreground/[0.06] z-[1]"
        >
          <HugeiconsIcon icon={Cancel01Icon} size={11} strokeWidth={2.5} />
        </button>
      )}
    </div>
  );

  const handleCardClick = React.useCallback(
    (project: Project) => onSelect(project.projectNo),
    [onSelect],
  );
  const handleQuickAsk = React.useCallback(
    (e: React.MouseEvent, project: Project) =>
      setQuickAsk({ project, x: e.clientX, y: e.clientY }),
    [],
  );
  const handleCardMenu = React.useCallback(
    (e: React.MouseEvent, project: Project) =>
      setMenu({ project, x: e.clientX, y: e.clientY }),
    [],
  );

  return (
    <GlassPanel
      tone="default"
      className="rounded-2xl flex flex-col h-full overflow-hidden"
    >
      <div className="px-3 pt-3 pb-2 shrink-0">
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <h2 className="text-sm font-semibold flex shrink-0 items-center gap-2">
            {t("proj.list.title")}
            <span
              className="inline-flex items-center gap-0.5 h-5 px-2 rounded-full text-[0.6875rem] font-bold tabular-nums"
              style={{
                backgroundColor: accent.tint,
                color: accent.solid,
                boxShadow: `inset 0 0 0 1px ${accent.ring}`,
              }}
            >
              {visible.length}
              {visible.length !== total && (
                <span className="opacity-60">/{total}</span>
              )}
            </span>
          </h2>
          {
}
          <MirrorFreshness compact />
        </div>
        {segmentTrigger ? (
          <div className="flex items-center gap-1.5">
            <motion.div
              layout
              transition={TOGGLE_TRANSITION}
              className={activeField === "search" ? "flex-1 min-w-0" : "shrink-0"}
            >
              {activeField === "search" ? (
                searchInput
              ) : (
                <CollapsedFieldButton
                  label={t("proj.list.search")}
                  hasValue={query.trim().length > 0}
                  accent={accent}
                  onClick={() => setActiveField("search")}
                  icon={
                    <HugeiconsIcon
                      icon={Search01Icon}
                      size={16}
                      strokeWidth={2.25}
                    />
                  }
                />
              )}
            </motion.div>
            <motion.div
              layout
              transition={TOGGLE_TRANSITION}
              className={
                activeField === "segment" ? "flex-1 min-w-0" : "shrink-0"
              }
            >
              {activeField === "segment" ? (
                <div className="w-full min-w-0">{segmentTrigger}</div>
              ) : (
                <CollapsedFieldButton
                  label={t("proj.list.segment")}
                  hasValue={(segmentSelectedCount ?? 0) > 0}
                  accent={accent}
                  onClick={() => setActiveField("segment")}
                  icon={<Layers className="size-4" strokeWidth={2.25} />}
                />
              )}
            </motion.div>
            {filterTrigger}
          </div>
        ) : (
          <div className="flex items-center gap-1.5">
            <div className="flex-1 min-w-0">{searchInput}</div>
            {filterTrigger}
          </div>
        )}
      </div>

      <div className="flex-1 min-h-0 min-w-0 overflow-y-auto overflow-x-hidden px-2 pb-3 space-y-1.5">
        {visible.map((p) => (
          <ProjectCard
            key={p.projectNo}
            project={p}
            selected={selectedId === p.projectNo}
            onClick={handleCardClick}
            onQuickAsk={handleQuickAsk}
            onContextMenu={handleCardMenu}
          />
        ))}
        {visible.length === 0 && (
          <div className="text-center text-xs text-muted-foreground py-8">
            {t("proj.list.noResults")}
          </div>
        )}
      </div>

      {menu && (
        <CellContextMenu
          x={menu.x}
          y={menu.y}
          onClose={() => setMenu(null)}
          items={[
            {
              key: "ask",
              label: t("proj.card.askInChat"),
              icon: Robot01Icon,
              accent: TYRO_CHAT_TONE.gradient,
              onSelect: () =>
                setQuickAsk({ project: menu.project, x: menu.x, y: menu.y }),
            },
            {
              key: "copy",
              label: t("proj.menu.copyNo"), icon: Copy01Icon,
              done: t("fc.ask.copied"),
              onSelect: () => navigator.clipboard?.writeText(menu.project.projectNo),
            },
            {
              key: "refresh",
              separatorBefore: true,
              label: t("proj.menu.refresh"),
              icon: RefreshIcon,
              onSelect: () => {
                const no = menu.project.projectNo;
                const toastRef = startRefreshToast({ title: t("proj.refresh.running", { no }) });
                refreshProject(no)
                  .then((r) =>
                    toastRef.success({
                      title: t("proj.refresh.done", { no }),
                      detail: t("proj.refresh.doneBody", { ship: r.ship, lines: r.lines }),
                    }),
                  )
                  .catch((e: unknown) =>
                    toastRef.error({
                      title: t("proj.refresh.failed"),
                      detail: e instanceof Error ? e.message : String(e),
                    }),
                  );
              },
            },
            ...(canEdit
              ? [
                  {
                    key: "edit",
                    label: t("proj.menu.edit"),
                    icon: Edit02Icon,
                    onSelect: () => setEditingNo(menu.project.projectNo),
                  },
                ]
              : []),
          ]}
        />
      )}

      <ProjectEditDialog
        project={editing}
        open={canEdit && editingNo !== null}
        onOpenChange={(o) => !o && setEditingNo(null)}
      />

      {quickAsk && (
        <ProjectQuickAsk
          project={quickAsk.project}
          anchor={{ x: quickAsk.x, y: quickAsk.y }}
          onClose={() => setQuickAsk(null)}
          onSelectProject={() => onSelect(quickAsk.project.projectNo)}
        />
      )}
    </GlassPanel>
  );
}

function CollapsedFieldButton({
  icon,
  label,
  hasValue,
  onClick,
  accent,
}: {
  icon: React.ReactNode;
  label: string;
  hasValue: boolean;
  onClick: () => void;
  accent: ReturnType<typeof useBrandAccent>;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={cn(
        "relative h-9 w-9 grid place-items-center rounded-full shrink-0",
        "bg-[color-mix(in_oklab,var(--card)_70%,transparent)] backdrop-blur-xl backdrop-saturate-150",
        "ring-1 ring-foreground/15 hover:ring-foreground/30 transition-shadow"
      )}
      style={{
        boxShadow:
          "0 4px 12px -4px color-mix(in oklab, var(--foreground) 18%, transparent), inset 0 1px 0 0 var(--spec-highlight)",
      }}
    >
      <span style={{ color: accent.solid }} className="grid place-items-center">
        {icon}
      </span>
      {hasValue && (
        <span
          aria-hidden
          className="absolute -top-0.5 -right-0.5 size-2.5 rounded-full ring-2 ring-card"
          style={{ backgroundColor: accent.solid }}
        />
      )}
    </button>
  );
}
