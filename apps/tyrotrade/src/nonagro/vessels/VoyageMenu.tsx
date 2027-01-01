import * as React from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import Copy01Icon from "@hugeicons/core-free-icons/Copy01Icon";
import Edit02Icon from "@hugeicons/core-free-icons/Edit02Icon";
import MoreHorizontalIcon from "@hugeicons/core-free-icons/MoreHorizontalIcon";
import RefreshIcon from "@hugeicons/core-free-icons/RefreshIcon";
import Robot01Icon from "@hugeicons/core-free-icons/Robot01Icon";
import { can, PERMISSIONS } from "@/access";
import { CellContextMenu, type ContextMenuItem } from "@/freight/components/common/CellContextMenu";
import { TYRO_CHAT_TONE } from "@/freight/components/layout/TyroChatButton";
import { ProjectQuickAsk } from "@/freight/components/projects/ProjectQuickAsk";
import type { Project } from "@/freight/lib/dataverse/entities";
import { refreshProject } from "@/freight/lib/dataverse/refreshProject";
import { useAccess } from "@/hooks/useAccess";
import { startRefreshToast } from "@/lib/refreshToast";
import { useSurface } from "@/nonagro/surface";
import { useOpenVoyageMenu, type MenuState } from "./menu";
import { useEvoLocale } from "./strings";

const ProjectEditDialog = React.lazy(() =>
  import("@/freight/components/projects/ProjectEditDialog").then((m) => ({ default: m.ProjectEditDialog })),
);

export function RowMenuButton({ project }: { project: Project }) {
  const open = useOpenVoyageMenu();
  const { t } = useEvoLocale();
  if (!open) return null;
  return (
    <button
      type="button"
      className="evo-rowact"
      aria-haspopup="menu"
      aria-label={t("evo.act.more", { no: project.projectNo })}
      title={t("proj.card.actions")}
      onClick={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        open({ project, x: r.left, y: r.bottom });
      }}
    >
      <HugeiconsIcon icon={MoreHorizontalIcon} size={16} strokeWidth={2} />
    </button>
  );
}

export function VoyageMenuLayer({
  state,
  setState,
  projects,
  onPick,
}: {
  state: MenuState;
  setState: React.Dispatch<React.SetStateAction<MenuState>>;
  projects: readonly Project[];
  onPick: (no: string) => void;
}) {
  const { t } = useEvoLocale();
  const access = useAccess();
  const canEdit = useSurface() === "trade" && can(access, PERMISSIONS.VESSELS_EDIT);
  const [editLoaded, setEditLoaded] = React.useState(false);
  const editing = canEdit && state.editingNo ? (projects.find((p) => p.projectNo === state.editingNo) ?? null) : null;
  const m = state.menu;

  const items: ContextMenuItem[] = !m
    ? []
    : [
        {
          key: "ask",
          label: t("proj.card.askInChat"),
          icon: Robot01Icon,
          accent: TYRO_CHAT_TONE.gradient,
          onSelect: () => setState((s) => ({ ...s, ask: m })),
        },
        {
          key: "copy",
          label: t("proj.menu.copyNo"),
          icon: Copy01Icon,
          done: t("fc.ask.copied"),
          onSelect: () => void navigator.clipboard?.writeText(m.project.projectNo).catch(() => undefined),
        },
        {
          key: "refresh",
          separatorBefore: true,
          label: t("evo.act.refresh"),
          icon: RefreshIcon,
          onSelect: () => {
            const no = m.project.projectNo;
            const toastRef = startRefreshToast({ title: t("proj.refresh.running", { no }) });
            refreshProject(no)
              .then((r) => toastRef.success({ title: t("proj.refresh.done", { no }), detail: t("proj.refresh.doneBody", { ship: r.ship, lines: r.lines }) }))
              .catch((e: unknown) => toastRef.error({ title: t("proj.refresh.failed"), detail: e instanceof Error ? e.message : String(e) }));
          },
        },
        ...(canEdit
          ? [
              {
                key: "edit",
                label: t("proj.menu.edit"),
                icon: Edit02Icon,
                onSelect: () => {
                  setEditLoaded(true);
                  setState((s) => ({ ...s, editingNo: m.project.projectNo }));
                },
              },
            ]
          : []),
      ];

  return (
    <>
      {m && (
        <CellContextMenu
          x={m.x}
          y={m.y}
          items={items}
          context={`${m.project.projectNo} · ${m.project.projectName}`}
          onClose={() => setState((s) => ({ ...s, menu: null }))}
        />
      )}
      {canEdit && editLoaded && (
        <React.Suspense fallback={null}>
          <ProjectEditDialog
            project={editing}
            open={state.editingNo !== null}
            onOpenChange={(o: boolean) => !o && setState((s) => ({ ...s, editingNo: null }))}
          />
        </React.Suspense>
      )}
      {state.ask && (
        <ProjectQuickAsk
          project={state.ask.project}
          anchor={{ x: state.ask.x, y: state.ask.y }}
          onClose={() => setState((s) => ({ ...s, ask: null }))}
          onSelectProject={() => onPick(state.ask!.project.projectNo)}
        />
      )}
    </>
  );
}
