import * as React from "react";
import type { Project } from "@/freight/lib/dataverse/entities";

export interface MenuAnchor {
  project: Project;
  x: number;
  y: number;
}

export type OpenVoyageMenu = (a: MenuAnchor) => void;

export const VoyageMenuContext = React.createContext<OpenVoyageMenu | null>(null);

export function useOpenVoyageMenu(): OpenVoyageMenu | null {
  return React.useContext(VoyageMenuContext);
}

export function anchorPoint(e: React.MouseEvent<HTMLElement>): { x: number; y: number } {
  if (e.clientX || e.clientY) return { x: e.clientX, y: e.clientY };
  const r = e.currentTarget.getBoundingClientRect();
  return { x: r.right - 8, y: r.top + 8 };
}

export function rowMenuProps(
  open: OpenVoyageMenu | null,
  project: Project,
): Pick<React.HTMLAttributes<HTMLElement>, "onContextMenu" | "onKeyDown"> {
  if (!open) return {};
  return {
    onContextMenu: (e) => {
      e.preventDefault();
      open({ project, ...anchorPoint(e) });
    },
    onKeyDown: (e) => {
      if (e.key !== "ContextMenu" && !(e.shiftKey && e.key === "F10")) return;
      e.preventDefault();
      const r = (e.target as HTMLElement).getBoundingClientRect();
      open({ project, x: r.right - 8, y: r.top + 8 });
    },
  };
}

export interface MenuState {
  menu: MenuAnchor | null;
  ask: MenuAnchor | null;
  editingNo: string | null;
}

export function menuBusy(s: MenuState): boolean {
  return !!(s.menu || s.ask || s.editingNo);
}

export const NO_MENU: MenuState = { menu: null, ask: null, editingNo: null };
