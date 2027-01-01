import * as React from "react";
import { useBrandAccent } from "@/freight/hooks/useBrandAccent";
import { cn } from "@/lib/utils";

export interface IconBadgeTone {
  gradient: string;
  ring: string;
  solid: string;
}

interface AccentIconBadgeProps {
  children: React.ReactNode;
  size?: "sm" | "md" | "lg";
  tone?: IconBadgeTone;
  className?: string;
}

const SIZE_TOKENS = {
  sm: "size-7 rounded-lg",
  md: "size-9 rounded-xl",
  lg: "size-10 rounded-xl",
} as const;

export function AccentIconBadge({
  children,
  size = "md",
  tone,
  className,
}: AccentIconBadgeProps) {
  const accent = useBrandAccent();
  const effectiveTone = tone ?? {
    gradient: accent.gradient,
    ring: accent.ring,
  };
  return (
    <span
      className={cn(
        "grid place-items-center shrink-0 shadow-sm text-white",
        SIZE_TOKENS[size],
        className
      )}
      style={{
        background: effectiveTone.gradient,
        boxShadow: `0 4px 12px -4px ${effectiveTone.ring}, inset 0 1px 0 0 rgba(255,255,255,0.25)`,
      }}
    >
      {children}
    </span>
  );
}


function makeTone(base: string): IconBadgeTone {
  return {
    gradient: `linear-gradient(135deg, color-mix(in oklab, ${base} 74%, white) 0%, ${base} 55%, color-mix(in oklab, ${base} 66%, black) 100%)`,
    ring: `color-mix(in oklab, ${base} 55%, transparent)`,
    solid: base,
  };
}

export const TONE_CARGO: IconBadgeTone = makeTone("var(--warning)");

export const TONE_EXPENSE: IconBadgeTone = makeTone("var(--pl-neg)");

export const TONE_SEA: IconBadgeTone = {
  gradient:
    "linear-gradient(135deg, var(--accent-grad-1) 0%, var(--accent-grad-2) 55%, var(--accent-grad-3) 100%)",
  ring: "color-mix(in oklab, var(--brand-deep) 55%, transparent)",
  solid: "var(--brand-text)",
};

export const TONE_ROAD: IconBadgeTone = makeTone("var(--chart-4)");

export const TONE_PL: IconBadgeTone = makeTone("var(--pl-pos)");

export const TONE_FORECAST: IconBadgeTone = makeTone(
  "color-mix(in oklab, var(--brand-via) 62%, var(--muted-foreground))"
);

export const TONE_CURRENCY: IconBadgeTone = makeTone(
  "color-mix(in oklab, var(--pl-pos) 55%, var(--brand-via))"
);

export const TONE_CORRIDOR: IconBadgeTone = makeTone("var(--chart-3)");

export const TONE_VELOCITY: IconBadgeTone = makeTone(
  "color-mix(in oklab, var(--brand-deep) 62%, var(--pl-neg))"
);

export const TONE_COUNTERPARTY: IconBadgeTone = makeTone(
  "color-mix(in oklab, var(--pl-neg) 68%, var(--brand-from))"
);

export const TONE_AI: IconBadgeTone = makeTone("var(--brand-from)");
