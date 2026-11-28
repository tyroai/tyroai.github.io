import * as React from "react";

/**
 * Tam ekran sunum. Tam ekrana alınan şey sayfanın kökü DEĞİL, belgenin kendisi; sayfa kabuğun
 * üstüne `data-present` ile serilir (evo.css).
 *
 * ⚠️ Sebep: tam ekranda yalnız tam ekrana alınan öğenin içi çizilir. Sefer dosyası, gider ve K&Z
 * dökümleri, süzgeç, menüler ve ipuçları `document.body`ye portal ediliyor; kök tam ekrandayken
 * hepsi açılıyor ama görünmüyordu (sahada: "sunum modunda gider, sipariş açılmıyor").
 * Belge tam ekrandayken portallar da içeride kalır.
 *
 * `mine`: belgeyi tam ekrana BU sayfa aldıysa sunum açıktır; başka bir sebeple tam ekran olunca
 * sayfa kabuğu örtmez.
 */
export function usePresentation() {
  const [on, setOn] = React.useState(false);
  const mine = React.useRef(false);

  React.useEffect(() => {
    const sync = () => {
      const full = document.fullscreenElement === document.documentElement;
      if (!full) mine.current = false;
      setOn(full && mine.current);
    };
    document.addEventListener("fullscreenchange", sync);
    return () => {
      document.removeEventListener("fullscreenchange", sync);
      // Sayfadan sunumdayken ayrılan kişi, kabuğu artık örtmeyen bir tam ekranda kalmasın.
      if (mine.current && document.fullscreenElement) void document.exitFullscreen().catch(() => {});
      mine.current = false;
    };
  }, []);

  const toggle = React.useCallback(() => {
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => {});
      return;
    }
    mine.current = true;
    document.documentElement.requestFullscreen().catch(() => {
      mine.current = false;
    });
  }, []);

  return { on, toggle, supported: typeof document !== "undefined" && document.fullscreenEnabled };
}

export type Presentation = ReturnType<typeof usePresentation>;
