import * as React from "react";

export function useAskPosition(
  anchor: { x: number; y: number },
  ref: React.RefObject<HTMLElement | null>,
): { left: number; top: number } {
  const [pos, setPos] = React.useState({ left: anchor.x, top: anchor.y });

  React.useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;

    const coarse = window.matchMedia?.("(pointer: coarse)").matches ?? false;

    function place() {
      const node = ref.current;
      if (!node) return;
      const rect = node.getBoundingClientRect();
      if (!coarse) {
        setPos({
          left: Math.max(12, Math.min(anchor.x, window.innerWidth - rect.width - 12)),
          top: Math.max(12, Math.min(anchor.y, window.innerHeight - rect.height - 12)),
        });
        return;
      }
      const vv = window.visualViewport;
      const vTop = vv?.offsetTop ?? 0;
      const vLeft = vv?.offsetLeft ?? 0;
      const vWidth = vv?.width ?? window.innerWidth;
      const vHeight = vv?.height ?? window.innerHeight;
      const left = vLeft + Math.max(12, (vWidth - rect.width) / 2);
      const top = Math.max(vTop + 12, vTop + vHeight - rect.height - 12);
      setPos({ left, top });
    }

    place();
    if (!coarse) return;

    const vv = window.visualViewport;
    vv?.addEventListener("resize", place);
    vv?.addEventListener("scroll", place);
    return () => {
      vv?.removeEventListener("resize", place);
      vv?.removeEventListener("scroll", place);
    };
  }, [anchor.x, anchor.y, ref]);

  return pos;
}
