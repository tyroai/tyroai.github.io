import * as React from "react";

/**
 * Kaydırma kutusu YATAYDA taşıyor mu?
 *
 * Neden gerekiyor: gruplu tabloların ilk kolonu kimliği taşır ve yatay
 * kaydırmada ekranda kalması için `sticky` + OPAK zemin ister. Ama opak
 * zemin `--background`, panel ise cam (gradyan + backdrop-filter): ikisi
 * asla birebir tutmaz ve kolonun sağ kenarında görünür bir dikiş kalır.
 * Gerçekleşen tablosunda bu göze batmıyor çünkü yapışkan kolon 56px'lik
 * sıra numarası ve dikiş panelin kenarına düşüyor; gruplu tablolarda ise
 * kolon geniş ve dikiş ekranın ortasında duruyor.
 *
 * Çözüm: yapışkanlığı yalnızca taşma VARKEN aç. Taşma yoksa kaydırma da
 * yok, dolayısıyla yapışkanlığın işlevi de yok.
 */
export function useHorizontalOverflow(
  ref: React.RefObject<HTMLElement | null>,
): boolean {
  const [overflowing, setOverflowing] = React.useState(false);

  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let frame = 0;
    const measure = () => {
      cancelAnimationFrame(frame);
      // rAF: ResizeObserver geri çağrısı içinde okuma yapmak "loop
      // completed with undelivered notifications" uyarısı üretebiliyor.
      frame = requestAnimationFrame(() => {
        setOverflowing(el.scrollWidth > el.clientWidth + 1);
      });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    // İçerik değişimi (grup açılması) da genişliği değiştirebilir.
    const mo = new MutationObserver(measure);
    mo.observe(el, { childList: true, subtree: true });
    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
      mo.disconnect();
    };
  }, [ref]);

  return overflowing;
}
