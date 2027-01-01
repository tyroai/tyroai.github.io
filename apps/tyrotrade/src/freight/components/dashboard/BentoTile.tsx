import * as React from "react";
import { motion, useReducedMotion, type Variants } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import type { IconSvgElement } from "@hugeicons/react";
import { GlassPanel } from "@/freight/components/glass/GlassPanel";
import { useLocale } from "@/hooks/useLocale";
import { cn } from "@/lib/utils";
import { useBrandAccent } from "@/freight/hooks/useBrandAccent";
import type { IconBadgeTone } from "@/freight/components/details/AccentIconBadge";

type Tone = "default" | "strong" | "subtle";

export interface BentoTileSpan {
  span?: string;
  rowSpan?: string;
}

export interface BentoTileProps extends BentoTileSpan {
  title?: string;
  subtitle?: string;
  icon?: IconSvgElement;
  iconTone?: IconBadgeTone;
  tone?: Tone;
  interactive?: boolean;
  onClick?: (e: React.MouseEvent) => void;
  headerAction?: React.ReactNode;
  className?: string;
  children?: React.ReactNode;
}

export const tileVariants: Variants = {
  hidden: { opacity: 0, y: 8 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.25, ease: [0.22, 1, 0.36, 1] },
  },
};

export function BentoTile({
  span,
  rowSpan,
  title,
  subtitle,
  icon,
  iconTone,
  tone = "default",
  interactive = true,
  onClick,
  headerAction,
  className,
  children,
}: BentoTileProps) {
  const accent = useBrandAccent();
  const reduceMotion = useReducedMotion();
  const effectiveTone: IconBadgeTone = iconTone ?? {
    gradient: accent.gradient,
    ring: accent.ring,
    solid: accent.solid,
  };

  const { locale } = useLocale();

  const handleClick = (e: React.MouseEvent) => {
    if (!onClick) return;
    if (!e.currentTarget.contains(e.target as Node)) return;
    const el = e.target as HTMLElement;
    if (el.closest('button, a, input, select, textarea, [role="button"], [role="tab"], [data-no-card-click]'))
      return;
    const sel = window.getSelection();
    if (sel && !sel.isCollapsed && sel.toString().trim()) return;
    onClick(e);
  };

  return (
    <motion.div
      variants={tileVariants}
      onClick={onClick ? handleClick : undefined}
      className={cn(
        "min-w-0 min-h-0",
        interactive && !reduceMotion && " transition-transform duration-200",
        span,
        rowSpan,
        onClick && "cursor-pointer"
      )}
    >
      <GlassPanel
        tone={tone}
        className={cn(
          "h-full rounded-2xl overflow-hidden group",
          "transition-shadow duration-200",
          interactive &&
            "hover:shadow-[inset_0_0_0_1px_var(--bento-ring),var(--shadow-glass)]",
          className
        )}
        style={
          {
            "--bento-ring": accent.ringStrong,
          } as React.CSSProperties
        }
      >
        <div className="p-4 flex flex-col gap-2 h-full min-w-0">
          {(title || icon || headerAction) && (
            <header className="flex items-center gap-2.5 min-w-0">
              {icon && (
                <HugeiconsIcon
                  icon={icon}
                  size={18}
                  strokeWidth={1.75}
                  style={{ color: effectiveTone.solid }}
                  className="shrink-0"
                />
              )}
              <div className="min-w-0 flex-1">
                {title && (
                  <div lang={locale} className="text-[0.6875rem] font-bold uppercase tracking-[0.12em] text-foreground truncate">
                    {title}
                  </div>
                )}
                {subtitle && (
                  <div className="text-[0.65625rem] text-muted-foreground/80 truncate mt-0.5">
                    {subtitle}
                  </div>
                )}
              </div>
              {headerAction && <div className="shrink-0">{headerAction}</div>}
            </header>
          )}
          <div className="relative flex-1 min-w-0">{children}</div>
        </div>
      </GlassPanel>
    </motion.div>
  );
}
