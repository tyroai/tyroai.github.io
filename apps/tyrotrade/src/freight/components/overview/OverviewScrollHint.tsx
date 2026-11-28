import * as React from "react";
import { ChevronDown } from "@/freight/icons";
import { useLocale } from "@/hooks/useLocale";

/**
 * E.M Bakış'ın sağ rayındaki iki liste kartının (Gemi Demurajları · Ödeme
 * Bekleyen Gemiler) "aşağıda devamı var" işareti — ve onu AŞAĞI KAYDIRAN
 * düğme.
 *
 * ⚠️ **OK BİR HİNT DEĞİL, DÜĞMEYDİ — SAHADA BİLDİRİLDİ** (2026-09-16:
 * *"demuraj ve ödeme kartındaki alt oklar çalışmıyor"*). Eski hâlde şerit
 * `aria-hidden` + `pointer-events-none` idi: ok bir kontrol gibi duruyor
 * ama tıklama ALTINDAKİ satıra düşüyor ve kullanıcı istemediği bir sefere
 * gidiyordu. Bu deponun kuralı açık — affordans yalan söylemez; bir şey
 * düğmeye benziyorsa düğme OLACAK, benzemiyorsa ok çizilmeyecek.
 *
 * ⚠️ **GRADYAN HÂLÂ `pointer-events-none`.** Kaybolan tek şey okun altındaki
 * satırın tıklanabilirliği olmamalı: şerit 36px yüksekliğinde ve listenin
 * son satırının üstüne biniyor. Tıklama hedefi yalnız okun KENDİSİ (32px,
 * kaba işaretçide 36px).
 *
 * ⚠️ **DÜĞME YALNIZ GEREKTİĞİNDE DOM'DA.** `opacity-0` bir öğeyi sekme
 * sırasından ve isabet testinden ÇIKARMAZ (CLAUDE.md'nin genel kuralı);
 * dibe inildiğinde geride odaklanabilir bir hayalet düğme kalmamalı.
 * Gradyan ise opaklıkla solmaya devam ediyor — görünüş değişmedi.
 */
export function useScrollHint(...deps: unknown[]) {
  const scrollRef = React.useRef<HTMLDivElement>(null);
  const [moreBelow, setMoreBelow] = React.useState(false);
  const [thumb, setThumb] = React.useState<ScrollThumb | null>(null);

  const sync = React.useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    // >4px of unseen content below the viewport → there's more to scroll.
    const more = el.scrollHeight - el.clientHeight - el.scrollTop > 4;
    setMoreBelow((prev) => (prev === more ? prev : more));
    // Çizilen çubuğun konumu — taşma yoksa çubuk da yok.
    const next = thumbOf(el);
    setThumb((prev) =>
      prev === next ||
      (prev && next && prev.top === next.top && prev.height === next.height)
        ? prev
        : next
    );
  }, []);

  // Re-evaluate on mount, when the row set changes, and whenever the
  // scroll box is resized (responsive reflow / theme font swap).
  React.useEffect(() => {
    sync();
    const el = scrollRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(sync);
    ro.observe(el);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sync, ...deps]);

  /** Bir "sayfa" aşağı kaydırır — tam ekran değil %80: kullanıcı nerede
   *  kaldığını görsün diye bir satırlık örtüşme bırakılır. */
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

/** Çizilen kaydırma çubuğunun konumu, iz yüksekliğinin yüzdesi olarak. */
export interface ScrollThumb {
  top: number;
  height: number;
}

function thumbOf(el: HTMLElement): ScrollThumb | null {
  const { scrollHeight, clientHeight, scrollTop } = el;
  if (scrollHeight - clientHeight <= 1) return null;
  // Taban %12: çok uzun listede bile tutulabilir bir hap kalsın.
  const height = Math.max((clientHeight / scrollHeight) * 100, 12);
  const maxScroll = scrollHeight - clientHeight;
  const top = (scrollTop / maxScroll) * (100 - height);
  return { top: Math.round(top * 10) / 10, height: Math.round(height * 10) / 10 };
}

/**
 * Listenin HER ZAMAN görünen kaydırma çubuğu (2026-09-28, sahada: *"scroll
 * başka sekmedeyken görünüyor sadece; hep görünür ama biraz solda olsun"*).
 *
 * ⚠️ **TARAYICININ ÇUBUĞU KULLANILMIYOR.** Windows'ta Chromium ya oklu
 * klasik çubuk çiziyor ya da (Fluent/overlay kipinde) çubuğu imleç
 * listeye gelene kadar SAKLIYOR — ikisi de kontrolümüzde değil ve yerini
 * CSS ile kaydırmak mümkün değil. Yerel çubuk `no-scrollbar` ile gizli;
 * bu iz aynı kaydırma konumunu okuyor, kenardan içeride duruyor ve
 * sürüklenebiliyor. Tekerlek/dokunma/klavye kaydırması yerel, değişmedi.
 */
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
