import * as React from "react";

const STORAGE_KEY = "tyrotrade-overview-cards-v1";

export type OverviewCardId = "demurrage" | "pending";

function readCollapsed(): Set<OverviewCardId> {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return new Set();
    return new Set(
      raw
        .split(",")
        .map((s) => s.trim())
        .filter((s): s is OverviewCardId => s === "demurrage" || s === "pending")
    );
  } catch {
    return new Set();
  }
}

export interface OverviewCardState {
  isOpen: (id: OverviewCardId) => boolean;
  toggle: (id: OverviewCardId) => void;
}

export function useOverviewCardState(): OverviewCardState {
  const [collapsed, setCollapsed] = React.useState<Set<OverviewCardId>>(
    readCollapsed
  );

  const toggle = React.useCallback((id: OverviewCardId) => {
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      try {
        window.localStorage.setItem(STORAGE_KEY, [...next].join(","));
      } catch {
      }
      return next;
    });
  }, []);

  const isOpen = React.useCallback(
    (id: OverviewCardId) => !collapsed.has(id),
    [collapsed]
  );

  return { isOpen, toggle };
}
