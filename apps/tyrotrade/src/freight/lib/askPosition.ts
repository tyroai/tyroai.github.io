import * as React from "react";

/**
 * Soru kutusunun konumu — masaüstünde çapada, dokunmatikte klavyenin ÜSTÜNDE.
 *
 * ⚠️ `position: fixed` iOS'ta klavyeyle birlikte KAYAR. Klavye açılınca
 * Safari düzen alanını (layout viewport) yukarı kaydırıp odaklanan alanı
 * görünür kılıyor; `fixed` bir kutu düzen alanına çapalı olduğu için ekranın
 * ÜSTÜNDEN dışarı çıkıyor. Bu yüzden kutu bir dönem "üste sabitlendi" ve
 * kullanıcı hiç göremedi — sorun klavyenin kutuyu örtmesi değil, kutunun
 * görünür alanın dışına taşınmasıydı.
 *
 * Çare tek doğru kaynağı okumak: `window.visualViewport`. Konum onun
 * `offsetTop` + `height` değerlerinden hesaplanır ve klavye açılıp
 * kapandıkça (`resize` + `scroll`) yeniden hesaplanır. Kutu görünür alanın
 * DİBİNE, klavyenin hemen üstüne oturur — bestecinin durduğu yer, yani
 * telefonda "yazılacak kutu" için beklenen yer.
 *
 * Masaüstünde hiçbir şey değişmez: kutu tıklanan noktada açılır, yalnızca
 * ekran kenarına taşmayacak şekilde kırpılır.
 */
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
      // Görünür alan — klavye açıkken `innerHeight`ten KÜÇÜKtür ve
      // `offsetTop` kadar aşağıdadır. `fixed` düzen alanına göre
      // konumlandığı için ikisini de eklemek zorundayız.
      const vv = window.visualViewport;
      const vTop = vv?.offsetTop ?? 0;
      const vLeft = vv?.offsetLeft ?? 0;
      const vWidth = vv?.width ?? window.innerWidth;
      const vHeight = vv?.height ?? window.innerHeight;
      const left = vLeft + Math.max(12, (vWidth - rect.width) / 2);
      // Dibe, klavyenin hemen üstüne. Kutu görünür alandan uzunsa üstten
      // 12px'e sabitlenir — kırpılacaksa ALTI kırpılsın: giriş alanı ve
      // gönder düğmesi kutunun üst yarısında.
      const top = Math.max(vTop + 12, vTop + vHeight - rect.height - 12);
      setPos({ left, top });
    }

    place();
    if (!coarse) return;

    // Klavye açılıp kapandıkça yeniden yerleştir. `scroll` de şart: iOS
    // klavyeyi açarken düzen alanını kaydırıyor ve `resize` her cihazda
    // ikisini birden bildirmiyor.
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
