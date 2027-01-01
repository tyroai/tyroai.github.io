import * as React from "react";
import { createPortal } from "react-dom";
import { HugeiconsIcon } from "@hugeicons/react";
import type { IconSvgElement } from "@hugeicons/react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useOverlayHost } from "@/freight/lib/overlayHost";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { ActionSheetMenu } from "./ActionSheetMenu";


export interface ContextMenuItem {
  key: string;
  label: string;
  icon: IconSvgElement;
  accent?: string;
  separatorBefore?: boolean;
  done?: string;
  onSelect: () => void;
}

const MIN_WIDTH = 184;
const GAP = 4;
const EDGE = 10;

type MenuProps = {
  x: number;
  y: number;
  items: ContextMenuItem[];
  context?: string;
  onClose: () => void;
};

export function CellContextMenu(props: MenuProps) {
  const phone = useMediaQuery("(max-width: 639.98px)");
  const pick = (item: ContextMenuItem) => {
    item.onSelect();
    if (item.done) toast.success(item.done);
    props.onClose();
  };
  return phone ? (
    <ActionSheetMenu context={props.context} items={props.items} onSelect={pick} onClose={props.onClose} />
  ) : (
    <FloatingMenu {...props} onPick={pick} />
  );
}

function FloatingMenu({
  x,
  y,
  items,
  onClose,
  onPick,
}: MenuProps & { onPick: (item: ContextMenuItem) => void }) {
  const ref = React.useRef<HTMLDivElement>(null);
  const [pos, setPos] = React.useState<{ left: number; top: number; origin: string } | null>(null);
  const [active, setActive] = React.useState(-1);

  React.useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const { width, height } = el.getBoundingClientRect();
    const flipX = x + width + EDGE > window.innerWidth;
    const flipY = y + height + GAP + EDGE > window.innerHeight;
    setPos({
      left: flipX ? Math.max(EDGE, x - width) : Math.min(x, window.innerWidth - width - EDGE),
      top: flipY ? Math.max(EDGE, y - height - GAP) : y + GAP,
      origin: `${flipY ? "bottom" : "top"} ${flipX ? "right" : "left"}`,
    });
  }, [x, y, items.length]);

  React.useEffect(() => {
    const close = (e?: Event) => {
      if (e && ref.current?.contains(e.target as Node)) return;
      onClose();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
        return;
      }
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        setActive((i) => {
          const step = e.key === "ArrowDown" ? 1 : -1;
          const next = i + step;
          if (next < 0) return items.length - 1;
          if (next >= items.length) return 0;
          return next;
        });
      }
      if (e.key === "Enter" && active >= 0 && active < items.length) {
        e.preventDefault();
        onPick(items[active]);
      }
    };
    window.addEventListener("pointerdown", close, { capture: true });
    window.addEventListener("keydown", onKey);
    window.addEventListener("scroll", close, true);
    return () => {
      window.removeEventListener("pointerdown", close, { capture: true });
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", close, true);
    };
  }, [onClose, onPick, items, active]);

  const host = useOverlayHost();

  return createPortal(
    <div
      ref={ref}
      role="menu"
      style={{
        left: pos?.left ?? x,
        top: pos?.top ?? y,
        minWidth: MIN_WIDTH,
        transformOrigin: pos?.origin ?? "top left",
        visibility: pos ? "visible" : "hidden",
      }}
      data-ask-layer=""
      className={cn(
        "pointer-events-auto fixed z-[60] w-max rounded-[0.6875rem] p-1",
        "max-w-[min(18rem,calc(100vw-1.5rem))]",
        "bg-popover",
        "ring-1 ring-foreground/10",
        "shadow-[0_12px_32px_-8px_rgba(0,0,0,0.28),0_2px_6px_-2px_rgba(0,0,0,0.16)]",
        "animate-in fade-in-0 zoom-in-[0.97] duration-[120ms] ease-out",
      )}
    >
      {items.map((item, i) => (
        <React.Fragment key={item.key}>
          {item.separatorBefore && (
            <div className="mx-1.5 my-1 h-px bg-foreground/10" role="separator" />
          )}
          <button
            type="button"
            role="menuitem"
            onMouseEnter={() => setActive(i)}
            onClick={() => onPick(item)}
            className={cn(
              "flex w-full items-center gap-2.5 rounded-[0.4375rem] px-2 py-[0.4375rem] text-left text-[0.78125rem] transition-colors",
              active === i
                ? "bg-brand text-background"
                : item.accent
                  ? "text-foreground"
                  : "text-foreground/80",
            )}
          >
            <span
              aria-hidden
              className={cn(
                "grid size-5 shrink-0 place-items-center",
                item.accent && "rounded-md text-white",
              )}
              style={item.accent && active !== i ? { background: item.accent } : undefined}
            >
              <HugeiconsIcon
                icon={item.icon}
                size={item.accent ? 11 : 13}
                strokeWidth={item.accent ? 2 : 1.9}
              />
            </span>
            <span className="min-w-0 flex-1 truncate">{item.label}</span>
          </button>
        </React.Fragment>
      ))}
    </div>,
    host as HTMLElement,
  );
}
