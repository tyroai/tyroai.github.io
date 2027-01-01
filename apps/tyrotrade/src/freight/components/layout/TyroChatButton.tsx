import * as React from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import Robot01Icon from "@hugeicons/core-free-icons/Robot01Icon";
import { useLocale } from "@/hooks/useLocale";
import { cn } from "@/lib/utils";

interface TyroChatButtonProps {
  onClick: () => void;
  className?: string;
  active?: boolean;
  compact?: boolean;
  unread?: number;
}

const TYRO_CHAT_GRADIENT =
  "linear-gradient(135deg, var(--accent-grad-1) 0%, var(--accent-grad-2) 55%, var(--accent-grad-3) 100%)";
const TYRO_CHAT_RING = "color-mix(in oklab, var(--brand-deep) 55%, transparent)";

export function TyroChatButton({
  onClick,
  className,
  active,
  compact,
  unread = 0,
}: TyroChatButtonProps) {
  const { t } = useLocale();
  return (
    <span className="relative inline-flex shrink-0">
    <button
      type="button"
      data-tyro-chat-trigger=""
      onClick={onClick}
      aria-label={
        (active ? t("ai.copilot.close.aria") : t("ai.copilot.open.aria")) +
        (unread > 0 ? ` — ${unread} ${t("ai.copilot.unread.aria")}` : "")
      }
      aria-pressed={active}
      className={cn(
        "group relative inline-flex items-center justify-center gap-2 shrink-0",
        compact
          ? "rounded-full size-9"
          : "rounded-full px-3.5 min-w-[6.875rem] h-9",
        "text-[0.8125rem] font-semibold text-white",
        "ring-1 ring-white/15 hover:ring-white/30",
        "transition-[color,background-color,border-color,box-shadow,opacity,transform,scale,translate] duration-200",
        "",
        "",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        "overflow-hidden",
        className
      )}
      style={{
        background: TYRO_CHAT_GRADIENT,
        boxShadow: active
          ? `0 0 0 2px color-mix(in oklab, var(--brand-via) 50%, transparent), 0 4px 12px -4px ${TYRO_CHAT_RING}, inset 0 1px 0 0 rgba(255,255,255,0.2)`
          : `0 4px 12px -4px ${TYRO_CHAT_RING}, inset 0 1px 0 0 rgba(255,255,255,0.2)`,
        opacity: active ? 0.85 : 1,
      }}
    >
            <HugeiconsIcon
        icon={Robot01Icon}
        size={16}
        strokeWidth={2}
        className={cn(
          "shrink-0 transition-transform duration-300 relative z-[1]",
          "rotate-0"
        )}
      />
      {
}
      {!compact && (
        <span
          className="relative z-[1] tracking-tight"
          style={{ transform: "translateY(1px)" }}
        >
          TYRO Chat
        </span>
      )}
    </button>
      {unread > 0 && (
        <span
          aria-hidden
          className={cn(
            "pointer-events-none absolute -top-1 -right-1 z-[1]",
            "min-w-[1.125rem] h-[1.125rem] px-1 rounded-full grid place-items-center",
            "text-[0.625rem] font-bold tabular-nums text-white",
            "bg-destructive ring-2 ring-background shadow-sm"
          )}
        >
          {unread > 9 ? "9+" : unread}
        </span>
      )}
    </span>
  );
}

export const TYRO_CHAT_TONE = {
  gradient: TYRO_CHAT_GRADIENT,
  ring: TYRO_CHAT_RING,
  solid: "var(--brand-deep)",
};
