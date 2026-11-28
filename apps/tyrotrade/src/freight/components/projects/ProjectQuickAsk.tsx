import * as React from "react";
import { createPortal } from "react-dom";
import { requestOpenChat, setPendingAsk } from "@/lib/chatBus";
import { ArrowUp } from "@/freight/icons";
import { HugeiconsIcon } from "@hugeicons/react";
import Robot01Icon from "@hugeicons/core-free-icons/Robot01Icon";
import { TYRO_CHAT_TONE } from "@/freight/components/layout/TyroChatButton";
import { useAskPosition } from "@/freight/lib/askPosition";
import type { Project } from "@/freight/lib/dataverse/entities";
import { useLocale } from "@/hooks/useLocale";
import { cn } from "@/lib/utils";

interface ProjectQuickAskProps {
  project: Project;
  anchor: { x: number; y: number };
  onClose: () => void;
  /** Called before submit so the chat panel can switch context to this project. */
  onSelectProject?: () => void;
}

/** Floating quick-ask popup rendered via portal at the right-click position. */
export function ProjectQuickAsk({ project, anchor, onClose, onSelectProject }: ProjectQuickAskProps) {
  const { t } = useLocale();
  const [question, setQuestion] = React.useState("");
  const inputRef = React.useRef<HTMLInputElement>(null);
  const popoverRef = React.useRef<HTMLDivElement>(null);

  // Auto-focus input when it mounts
  React.useEffect(() => {
    inputRef.current?.focus();
  }, []);

  // Close on outside click or Escape
  React.useEffect(() => {
    function handlePointerDown(e: PointerEvent) {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        onClose();
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("pointerdown", handlePointerDown, { capture: true });
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("pointerdown", handlePointerDown, { capture: true });
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);

  // Konum ortak: masaüstünde çapada, dokunmatikte klavyenin ÜSTÜNDE
  // (bkz. `askPosition.ts`).
  const pos = useAskPosition(anchor, popoverRef);

  function handleSubmit() {
    const q = question.trim();
    if (!q) return;
    onSelectProject?.();
    // Park the question, then open the chat. Parked rather than emitted
    // because the chat may not be mounted yet — the dock mounts it on open,
    // and an event fired before that has nobody to hear it. ChatScreen claims
    // it as soon as it is on screen and sends it for real.
    // A voyage question belongs to the trading agent, whoever was selected
    // last — asking a mail follow-up had left TYRO Office in the composer and
    // the project question went to it. ChatScreen resolves the name against
    // the visible list and silently keeps the current agent when that name
    // isn't in it (hidden in /settings, or renamed in the catalog).
    setPendingAsk({ question: q, context: project.projectNo, agent: "tyro trader" });
    requestOpenChat({ focusComposer: true });
    onClose();
  }

  return createPortal(
    <div
      ref={popoverRef}
      style={{ position: "fixed", left: pos.left, top: pos.top, zIndex: 9999 }}
      className={cn(
        "w-96 rounded-2xl overflow-hidden",
        // Floating overlay → popover surface, so it inverts in dark mode.
        "bg-[color-mix(in_oklab,var(--popover)_95%,transparent)] backdrop-blur-xl backdrop-saturate-150",
        "border border-border/50",
        "shadow-[0_16px_48px_-8px_color-mix(in_oklab,var(--foreground)_22%,transparent),0_4px_12px_-4px_color-mix(in_oklab,var(--foreground)_8%,transparent)]"
      )}
      onContextMenu={(e) => e.preventDefault()}
    >
      {/* Accent bar */}
      <div className="h-0.5 w-full" style={{ background: TYRO_CHAT_TONE.gradient }} />

      {/* Header */}
      <div className="px-4 pt-3.5 pb-2 flex items-start gap-2.5">
        <span
          className="size-8 rounded-xl grid place-items-center shrink-0 text-white mt-0.5"
          style={{
            background: TYRO_CHAT_TONE.gradient,
            boxShadow: `0 4px 8px -3px ${TYRO_CHAT_TONE.ring}`,
          }}
        >
          <HugeiconsIcon icon={Robot01Icon} size={15} strokeWidth={2} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[0.8125rem] font-semibold text-foreground leading-snug break-words line-clamp-3">
            {project.projectName}
          </p>
          <p className="text-[0.6875rem] text-muted-foreground leading-tight truncate mt-0.5">
            {project.projectNo}
          </p>
        </div>
      </div>

      {/* Input row */}
      <div className="px-3 pb-3.5">
        <div
          className={cn(
            "flex items-center gap-2 rounded-xl border border-border/50 bg-[color-mix(in_oklab,var(--muted)_80%,transparent)] px-3 py-2",
            "focus-within:border-brand-via/40 focus-within:shadow-[0_0_0_2px_color-mix(in_oklab,var(--brand-via)_10%,transparent)]",
            "transition-[color,background-color,border-color,box-shadow,opacity,transform,scale,translate] duration-150"
          )}
        >
          <input
            ref={inputRef}
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") { e.preventDefault(); handleSubmit(); }
            }}
            placeholder={t("proj.quickAsk.placeholder")}
            className="no-ios-zoom flex-1 bg-transparent text-[0.8125rem] outline-none placeholder:text-muted-foreground/50 min-w-0"
          />
          <button
            type="button"
            onClick={handleSubmit}
            disabled={!question.trim()}
            className="size-7 rounded-lg grid place-items-center shrink-0 text-white transition-[color,background-color,border-color,box-shadow,opacity,transform,scale,translate] disabled:opacity-30 disabled:pointer-events-none"
            style={{
              background: TYRO_CHAT_TONE.gradient,
              boxShadow: `0 3px 8px -2px ${TYRO_CHAT_TONE.ring}`,
            }}
          >
            <ArrowUp className="size-3.5" />
          </button>
        </div>
        <p className="text-[0.6875rem] text-muted-foreground/60 mt-1.5 px-0.5">
          {t("proj.quickAsk.hint")}
        </p>
      </div>
    </div>,
    document.body
  );
}
