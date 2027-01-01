import * as React from "react";
import { ChevronDown } from "@/freight/icons";
import { useLocale } from "@/hooks/useLocale";

export function useScrollHint(...deps: unknown[]) {
  const scrollRef = React.useRef<HTMLDivElement>(null);
  const [moreBelow, setMoreBelow] = React.useState(false);
  const [thumb, setThumb] = React.useState<ScrollThumb | null>(null);

  const sync = React.useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const more = el.scrollHeight - el.clientHeight - el.scrollTop > 4;
    setMoreBelow((prev) => (prev === more ? prev : more));
    const next = thumbOf(el);
    setThumb((prev) =>
      prev === next ||
      (prev && next && prev.top === next.top && prev.height === next.height)
        ? prev
        : next
    );
  }, []);

  React.useEffect(() => {
    sync();
    const el = scrollRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(sync);
    ro.observe(el);
    return () => ro.disconnect();
  }, [sync, ...deps]);

  const scrollDown = React.useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const reduce =
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({
      top: Math.max(el.clientHeight * 0.8, 80),
      behavior: reduce ? "auto" : "smooth",
    });
  }, []);

  return { scrollRef, moreBelow, thumb, onScroll: sync, scrollDown };
}

export interface ScrollThumb {
  top: number;
  height: number;
}

function thumbOf(el: HTMLElement): ScrollThumb | null {
  const { scrollHeight, clientHeight, scrollTop } = el;
  if (scrollHeight - clientHeight <= 1) return null;
  const height = Math.max((clientHeight / scrollHeight) * 100, 12);
  const maxScroll = scrollHeight - clientHeight;
  const top = (scrollTop / maxScroll) * (100 - height);
  return { top: Math.round(top * 10) / 10, height: Math.round(height * 10) / 10 };
}

export function OverviewScrollbar({
  thumb,
  scrollRef,
}: {
  thumb: ScrollThumb | null;
  scrollRef: React.RefObject<HTMLDivElement | null>;
}) {
  const trackRef = React.useRef<HTMLDivElement>(null);
  const drag = React.useRef<{ startY: number; startScroll: number } | null>(null);

  if (!thumb) return null;

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = scrollRef.current;
    if (!el) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { startY: e.clientY, startScroll: el.scrollTop };
  };
  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = scrollRef.current;
    const track = trackRef.current;
    if (!drag.current || !el || !track) return;
    const trackPx = track.clientHeight * (1 - thumb.height / 100);
    if (trackPx <= 0) return;
    const ratio = (e.clientY - drag.current.startY) / trackPx;
    el.scrollTop = drag.current.startScroll + ratio * (el.scrollHeight - el.clientHeight);
  };
  const onPointerUp = () => {
    drag.current = null;
  };

  return (
    <div
      ref={trackRef}
      aria-hidden
      className="absolute right-3 top-2 bottom-2 z-10 w-1.5 rounded-full bg-foreground/[0.07]"
    >
      <div
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        className="absolute inset-x-0 cursor-grab touch-none rounded-full bg-foreground/[0.28] transition-colors hover:bg-foreground/[0.45] active:cursor-grabbing active:bg-foreground/[0.55] before:absolute before:-inset-x-1.5 before:inset-y-0 before:content-['']"
        style={{ top: `${thumb.top}%`, height: `${thumb.height}%` }}
      />
    </div>
  );
}

export function OverviewScrollHint({
  moreBelow,
  onScrollDown,
}: {
  moreBelow: boolean;
  onScrollDown: () => void;
}) {
  const { t } = useLocale();
  return (
    <>
      <div
        aria-hidden
        className={`pointer-events-none absolute inset-x-0 bottom-0 h-9 bg-gradient-to-t from-[var(--glass-tint-strong)] to-transparent transition-opacity duration-200 ${
          moreBelow ? "opacity-100" : "opacity-0"
        }`}
      />
      {moreBelow && (
        <button
          type="button"
          onClick={onScrollDown}
          title={t("ov.common.scrollDown")}
          aria-label={t("ov.common.scrollDown")}
          className="absolute bottom-0.5 left-1/2 -translate-x-1/2 grid size-8 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-foreground/[0.08] hover:text-foreground [@media(pointer:coarse)]:size-9"
        >
          <ChevronDown className="size-4" strokeWidth={2.25} />
        </button>
      )}
    </>
  );
}
