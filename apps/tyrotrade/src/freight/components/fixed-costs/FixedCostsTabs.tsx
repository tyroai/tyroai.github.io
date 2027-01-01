import * as React from "react";
import { Segmented } from "@/freight/components/common/Segmented";
import { useLocale } from "@/hooks/useLocale";

export type FcTab = "actual" | "budget" | "planned" | "pnl";

export const FC_TABS: readonly FcTab[] = ["pnl", "budget", "planned", "actual"];

export function FixedCostsTabs({
  tab,
  onTabChange,
  panelMounted = true,
}: {
  tab: FcTab;
  onTabChange: (next: FcTab) => void;
  panelMounted?: boolean;
}) {
  const { t } = useLocale();
  const listRef = React.useRef<HTMLDivElement>(null);

  const options = React.useMemo(
    () => FC_TABS.map((value) => ({ value, label: t(`fc.tab.${value}`) })),
    [t],
  );

  const focusTab = React.useCallback((next: FcTab) => {
    onTabChange(next);
    requestAnimationFrame(() => {
      const el = listRef.current?.querySelector<HTMLButtonElement>(`[data-fc-tab="${next}"]`);
      el?.focus();
    });
  }, [onTabChange]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    const i = FC_TABS.indexOf(tab);
    if (e.key === "ArrowRight") {
      e.preventDefault();
      focusTab(FC_TABS[(i + 1) % FC_TABS.length]);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      focusTab(FC_TABS[(i - 1 + FC_TABS.length) % FC_TABS.length]);
    } else if (e.key === "Home") {
      e.preventDefault();
      focusTab(FC_TABS[0]);
    } else if (e.key === "End") {
      e.preventDefault();
      focusTab(FC_TABS[FC_TABS.length - 1]);
    }
  };

  return (
    <div
      ref={listRef}
      role="tablist"
      aria-label={t("fc.tab.aria")}
      onKeyDown={onKeyDown}
      className="flex w-full shrink-0 items-center md:w-auto"
    >
      <Segmented
        options={options}
        value={tab}
        onChange={(v) => onTabChange(v as FcTab)}
        className="grid w-full min-w-0 grid-cols-4 md:inline-flex md:w-auto"
        itemClassName="h-11 min-w-0 px-1.5 leading-[1.15] md:h-7 md:px-2.5 md:truncate [@media(pointer:coarse)]:min-h-9"
        itemProps={(value, active) => ({
          role: "tab",
          "aria-selected": active,
          "aria-controls": active && panelMounted ? `fc-panel-${value}` : undefined,
          id: `fc-tab-${value}`,
          tabIndex: active ? 0 : -1,
          "data-fc-tab": value,
        })}
      />
    </div>
  );
}
