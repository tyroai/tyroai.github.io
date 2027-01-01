import * as React from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import ArrowDown01Icon from "@hugeicons/core-free-icons/ArrowDown01Icon";
import Tick02Icon from "@hugeicons/core-free-icons/Tick02Icon";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useIsMobile } from "@/hooks/use-mobile";
import { useLocale } from "@/hooks/useLocale";
import { cn } from "@/lib/utils";
import { useBrandAccent } from "@/freight/hooks/useBrandAccent";
import { getNumberLocale } from "@/lib/numberLocale";

export interface TabItem {
  key: string;
  label: string;
  count?: number | null;
  pending?: boolean;
}

function hasCount(x: TabItem): boolean {
  return x.pending === true || x.count !== undefined;
}

function TabCount({ item }: { item: TabItem }) {
  const { t } = useLocale();
  if (item.pending) {
    return (
      <span
        role="status"
        aria-label={t("dm.tab.pending")}
        className="block h-1 w-2.5 animate-pulse rounded-full bg-current opacity-50"
      />
    );
  }
  if (item.count === null || item.count === undefined) return <>—</>;
  return <>{item.count.toLocaleString(getNumberLocale())}</>;
}

interface TabStripProps {
  tabs: TabItem[];
  activeKey: string;
  onChange: (key: string) => void;
  className?: string;
}

export function TabStrip({ tabs, activeKey, onChange, className }: TabStripProps) {
  const accent = useBrandAccent();
  const { t } = useLocale();
  const isMobile = useIsMobile();
  const [pickerOpen, setPickerOpen] = React.useState(false);
  const active = tabs.find((x) => x.key === activeKey) ?? tabs[0];

  if (isMobile) {
    return (
      <>
        <button
          type="button"
          onClick={() => setPickerOpen(true)}
          className={cn(
            "flex h-11 w-full items-center gap-2 rounded-xl border border-border/70 bg-card px-3 text-left",
            "transition-colors active:bg-accent/60",
            className,
          )}
        >
          <span className="min-w-0 flex-1 truncate text-[0.8125rem] font-semibold" style={{ color: accent.solid }}>
            {active?.label}
          </span>
          {active && hasCount(active) && (
            <span
              className="shrink-0 rounded-full px-1.5 py-0.5 text-[0.625rem] font-bold tabular-nums leading-none"
              style={{
                background: `color-mix(in oklab, ${accent.solid} 18%, transparent)`,
                color: accent.solid,
              }}
            >
              <TabCount item={active} />
            </span>
          )}
          <HugeiconsIcon icon={ArrowDown01Icon} className="size-4 shrink-0 text-muted-foreground" strokeWidth={2} />
        </button>

        <Sheet open={pickerOpen} onOpenChange={setPickerOpen}>
          <SheetContent side="bottom" className="max-h-[80dvh] p-0">
            <SheetHeader className="px-4 pb-2 pt-4 text-left">
              <SheetTitle className="text-[0.875rem]">{t("dm.tab.pick")}</SheetTitle>
            </SheetHeader>
            <ul className="max-h-[calc(80dvh-4rem)] divide-y divide-border/40 overflow-y-auto overscroll-contain pb-2">
              {tabs.map((x) => {
                const isActive = x.key === activeKey;
                return (
                  <li key={x.key}>
                    <button
                      type="button"
                      onClick={() => {
                        onChange(x.key);
                        setPickerOpen(false);
                      }}
                      className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors active:bg-accent/60"
                    >
                      <span
                        className={cn(
                          "min-w-0 flex-1 text-[0.8125rem]",
                          isActive ? "font-semibold" : "font-medium text-foreground/80",
                        )}
                        style={isActive ? { color: accent.solid } : undefined}
                      >
                        {x.label}
                      </span>
                      {hasCount(x) && (
                        <span className="shrink-0 text-[0.71875rem] tabular-nums text-muted-foreground">
                          <TabCount item={x} />
                        </span>
                      )}
                      {
}
                      <HugeiconsIcon
                        icon={Tick02Icon}
                        className={cn("size-4 shrink-0", !isActive && "opacity-0")}
                        strokeWidth={2.4}
                        style={isActive ? { color: accent.solid } : undefined}
                      />
                    </button>
                  </li>
                );
              })}
            </ul>
          </SheetContent>
        </Sheet>
      </>
    );
  }

  return (
    <div className={cn("flex flex-wrap gap-1", className)}>
      {tabs.map((t) => {
        const isActiveTab = t.key === activeKey;
        return (
          <button
            key={t.key}
            type="button"
            onClick={() => onChange(t.key)}
            className={cn(
              "relative inline-flex items-center gap-2 h-9 px-3.5 rounded-lg",
              "text-[0.78125rem] font-semibold whitespace-nowrap transition-colors",
              "outline-none focus-visible:ring-2 focus-visible:ring-ring",
              !isActiveTab && "text-muted-foreground hover:text-foreground hover:bg-foreground/[0.05]"
            )}
            style={isActiveTab ? { backgroundColor: accent.tint, color: accent.solid } : undefined}
          >
            {t.label}
            {hasCount(t) && (
              <span
                className={cn(
                  "inline-flex items-center justify-center rounded-full h-4.5 min-w-4.5 px-1.5",
                  "text-[0.625rem] font-bold tabular-nums leading-none",
                  isActiveTab ? "" : "bg-foreground/[0.08] text-muted-foreground"
                )}
                style={
                  isActiveTab
                    ? {
                        background: `color-mix(in oklab, ${accent.solid} 20%, transparent)`,
                        color: accent.solid,
                      }
                    : undefined
                }
              >
                <TabCount item={t} />
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
