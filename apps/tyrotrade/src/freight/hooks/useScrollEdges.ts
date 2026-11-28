import * as React from "react";

export interface ScrollEdges {
  /** Dikeyde kaydırılmış mı (yapışkan başlığın gölgesi bununla çıkar). */
  scrolledY: boolean;
  /** Sağda henüz görünmeyen kolon var mı (sağ kenar solması). */
  moreRight: boolean;
}

/**
 * Kaydırılan bir kabın kenar durumunu izler.
 *
 * Başlık altı ayraç her zaman çizili olunca içerik altından geçmediği hâlde
 * görünüyordu; gölge ancak içerik gerçekten altından kayarken anlam taşır.
 * Durum yalnız DEĞİŞTİĞİNDE yazılır: her kaydırma olayında yeniden çizim yok.
 */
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
    // Çağıran tablo içeriği değişince (satır/kolon) yeniden ölçtürür.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return [ref, edges];
}
