import * as React from "react";

export interface ScrollEdges {
  scrolledY: boolean;
  moreRight: boolean;
}

export function useScrollEdges<T extends HTMLElement>(
  deps: React.DependencyList = [],
): [React.RefObject<T | null>, ScrollEdges] {
  const ref = React.useRef<T | null>(null);
  const [edges, setEdges] = React.useState<ScrollEdges>({ scrolledY: false, moreRight: false });

  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      const next = {
        scrolledY: el.scrollTop > 0,
        moreRight: el.scrollLeft + el.clientWidth < el.scrollWidth - 1,
      };
      setEdges((cur) =>
        cur.scrolledY === next.scrolledY && cur.moreRight === next.moreRight ? cur : next,
      );
    };
    measure();
    el.addEventListener("scroll", measure, { passive: true });
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => {
      el.removeEventListener("scroll", measure);
      ro.disconnect();
    };
  }, deps);

  return [ref, edges];
}
