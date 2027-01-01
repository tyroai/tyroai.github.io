import * as React from "react";
import { ChevronDown } from "@/freight/icons";
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import { useLocale } from "@/hooks/useLocale";
import { useBrandAccent } from "@/freight/hooks/useBrandAccent";

export function OverviewCardHeader({
  icon,
  title,
  subtitle,
  headline,
  headlineTitle,
  open,
  onToggle,
  action,
}: {
  icon: IconSvgElement;
  title: string;
  subtitle: string;
  headline: string | null;
  headlineTitle?: string;
  open: boolean;
  onToggle: () => void;
  action?: React.ReactNode;
}) {
  const { t } = useLocale();
  const accent = useBrandAccent();

  return (
    <div className="flex items-center gap-1 px-4 pt-4 pb-2">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="group flex min-w-0 flex-1 items-center gap-2.5 rounded-lg text-left"
      >
        <span
          className="grid size-7 shrink-0 place-items-center rounded-lg"
          style={{
            background: accent.gradient,
            color: "var(--background)",
            boxShadow: `0 3px 8px -3px ${accent.ring}`,
          }}
          aria-hidden
        >
          <HugeiconsIcon icon={icon} size={14} strokeWidth={2} />
        </span>
        <span className="min-w-0 flex-1">
          {
}
          <span className="line-clamp-3 text-sm font-bold text-foreground leading-tight">
            {title}
          </span>
          {
}
          {open ? (
            <span className="block truncate text-[0.6875rem] text-muted-foreground leading-tight mt-0.5">
              {subtitle}
            </span>
          ) : headline ? (
            <span
              className="block truncate text-[0.8125rem] font-bold tabular-nums text-foreground leading-tight mt-0.5"
              title={headlineTitle}
            >
              {headline}
            </span>
          ) : null}
        </span>
        <ChevronDown
          className={`size-4 shrink-0 text-muted-foreground transition-transform ${
            open ? "" : "-rotate-90"
          }`}
          strokeWidth={2.25}
          aria-hidden
        />
        <span className="sr-only">
          {open ? t("ov.card.collapse") : t("ov.card.expand")}
        </span>
      </button>
      {action}
    </div>
  );
}
