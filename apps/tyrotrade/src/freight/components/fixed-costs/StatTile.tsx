import * as React from "react";
import { motion } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import type { IconSvgElement } from "@hugeicons/react";
import { GlassPanel } from "@/freight/components/glass/GlassPanel";
import { RichTooltip } from "@/freight/components/common/RichTooltip";
import type { IconBadgeTone } from "@/freight/components/details/AccentIconBadge";
import { useLocale } from "@/hooks/useLocale";

export function StatTile({
  label,
  index,
  icon,
  tone,
  reduceMotion,
  title,
  footer,
  hint,
  hintNote,
  meter,
  children,
}: {
  label: string;
  index: number;
  icon: IconSvgElement;
  tone: IconBadgeTone;
  reduceMotion: boolean;
  title?: string;
  footer?: React.ReactNode;
  hint?: string;
  hintNote?: string;
  meter?: { fraction: number; label: string };
  children: React.ReactNode;
}) {
  const { locale } = useLocale();
  const tile = (
      <GlassPanel
        tone="subtle"
        className="kpi-tile group relative flex h-full flex-col overflow-hidden px-4 py-4 transition-shadow duration-200"
        style={{ "--kpi-ring": tone.ring } as React.CSSProperties}
      >
        {
}
        {
}
        <HugeiconsIcon
          icon={icon}
          size={24}
          strokeWidth={1.5}
          aria-hidden
          className="pointer-events-none absolute right-4 top-4 shrink-0"
          style={{ color: tone.solid }}
        />
        <div className="relative flex min-w-0 flex-1 flex-col">
          {
}
          <div
            lang={locale}
            className="truncate pr-9 text-[0.625rem] font-bold uppercase tracking-[0.13em] text-foreground/[0.55]"
          >
            {label}
          </div>
          {
}
          <div
            title={title}
            className="mt-1 flex h-[2.125rem] items-center text-[1.375rem] font-bold leading-none tracking-tight text-foreground"
          >
            <span className="min-w-0 truncate">{children}</span>
          </div>
          {meter && (
            <div className="mt-2.5">
              <div
                role="img"
                aria-label={meter.label}
                className="relative h-[0.25rem] w-full overflow-hidden rounded-full bg-[var(--plane-2)] ring-1 ring-[var(--plane-line-soft)]"
              >
                <span
                  aria-hidden
                  className="absolute inset-y-0 left-0 w-full origin-left rounded-full bg-[color-mix(in_oklab,var(--foreground)_45%,transparent)] transition-transform duration-500 ease-out motion-reduce:transition-none"
                  style={{ transform: `scaleX(${Math.min(1, Math.max(0, meter.fraction))})` }}
                />
              </div>
            </div>
          )}

          {footer && (
            <div className="mt-auto pt-2 truncate text-[0.65625rem] leading-[0.875rem] text-foreground/[0.45]">
              {footer}
            </div>
          )}
        </div>
      </GlassPanel>
  );

  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: index * 0.04, ease: [0.22, 1, 0.36, 1] }}
      className="h-full min-w-0"
    >
      {
}
      {hint ? (
        <RichTooltip
          icon={icon}
          title={label}
          lead={hint}
          note={hintNote}
          side="bottom"
          align="start"
          width={300}
        >
          {tile}
        </RichTooltip>
      ) : (
        tile
      )}
    </motion.div>
  );
}

