import * as React from "react";
import { createPortal } from "react-dom";
import { HugeiconsIcon } from "@hugeicons/react";
import type { IconSvgElement } from "@hugeicons/react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useOverlayHost } from "@/freight/lib/overlayHost";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { ActionSheetMenu } from "./ActionSheetMenu";

/**
 * Sağ tık menüsü — Sabit Giderler'in hücreleri ve Sefer Takibi'nin proje
 * kartları için ortak.
 *
 * Tek başına bir bileşen olmasının sebebi tekrar değil, bir HATA: menüyü
 * kapatan dinleyici `window` üzerinde CAPTURE fazında çalışmak zorunda
 * (kapatma her yerden gelebilmeli), ama capture olay hedefe ulaşmadan ÖNCE
 * tetiklenir. Yani menünün kendi `stopPropagation`'ı asla yetişmez — React
 * işleyicileri kök kapsayıcıda, çok daha sonra çalışır. Bu haliyle menü
 * öğesine basınca menü `pointerdown`'da sökülüyor, `click` de artık var
 * olmayan düğmeye inemiyordu: iki kısayol da sessizce hiçbir şey yapmıyordu.
 *
 * "Dışına tıklama" bu yüzden bir DOM KAPSAMA kontrolüdür, propagation değil.
 * Kuralın tek kopyası burada durur.
 *
 * Portal + `position: fixed`: her iki çağıran da `overflow-auto` bir kutunun
 * içinde yaşıyor, akış içinde açılan menü kırpılırdı. Konum viewport
 * koordinatıdır, o yüzden herhangi bir kaydırma menüyü kapatır — çapası
 * altından akıp gitmiş olur.
 *
 * ── Yerleşim: KIRPMA değil ÇEVİRME ──────────────────────────────────────
 * Önceki sürüm yüksekliği `8 + öğe*36` diye TAHMİN ediyor ve kenara gelince
 * menüyü içeri çekiyordu; sonuç, imlecin menünün ORTASINDA kalması ve öğe
 * yüksekliği değiştiğinde tahminin bozulmasıydı. Artık menü ölçülüyor ve
 * sığmıyorsa imlecin diğer tarafına açılıyor — masaüstü menülerinin
 * davranışı bu. Ölçüm bitene kadar görünmez durur, yani yanlış yerde bir
 * kare çakması olmaz.
 */

export interface ContextMenuItem {
  key: string;
  label: string;
  icon: IconSvgElement;
  /** Marka renkli ikon kutusu — listede birincil eylemi işaretler. */
  accent?: string;
  /** Üstüne ince bir ayraç çizer; eylemleri gruplamak için. */
  separatorBefore?: boolean;
  /** Seçilince kısa onay ("Kopyalandı"): sessiz kalan pano işi olmuş mu belli değildi. */
  done?: string;
  onSelect: () => void;
}

/** Alt sınır: kısa etiketlerde menü komik derecede dar kalmasın. Üst sınır
 *  `max-w` ile CSS'te; masaüstü menüleri İÇERİĞE göre genişler, sabit
 *  genişlik "Proje numarasını ko…" gibi gereksiz kırpmalar üretiyordu. */
const MIN_WIDTH = 184;
/** İmleçle menü arasındaki küçük boşluk — imleç ilk öğenin üstüne binmesin. */
const GAP = 4;
const EDGE = 10;

type MenuProps = {
  x: number;
  y: number;
  items: ContextMenuItem[];
  /** Neyin üstünde açıldığı (satır bağlamı); telefonda işlem listesinin başında yazar. */
  context?: string;
  onClose: () => void;
};

/** Telefonda alttan işlem listesi, geniş ekranda imleçten açılan menü. */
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

  // Ölçüp yerleştir. `useLayoutEffect`: boyamadan ÖNCE, yoksa menü bir kare
  // boyunca yanlış yerde görünür.
  React.useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const { width, height } = el.getBoundingClientRect();
    const flipX = x + width + EDGE > window.innerWidth;
    const flipY = y + height + GAP + EDGE > window.innerHeight;
    setPos({
      left: flipX ? Math.max(EDGE, x - width) : Math.min(x, window.innerWidth - width - EDGE),
      top: flipY ? Math.max(EDGE, y - height - GAP) : y + GAP,
      // Açılış animasyonu TIKLANAN köşeden büyür — menü imleçten çıkıyormuş
      // gibi görünür, ekranın ortasından belirmiş gibi değil.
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
      // Klavyeyle gezinme: masaüstü menülerinin sözleşmesi. Yalnızca fareyle
      // kullanılabilen bir menü, klavyeyle çalışan için çıkmaz sokak.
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
    // `true`: kaydırma olayları köpürmez, ama capture fazında herhangi bir
    // kaydırıcıdan gelen olay window'a uğrar.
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
        // Ölçüm bitmeden görünmez: ilk kare doğru yerde olsun.
        visibility: pos ? "visible" : "hidden",
      }}
      /* `data-ask-layer` + `pointer-events-auto`: bu menü modal bir
         panelin (Radix Sheet) içinden de açılıyor. Asıl çare portal
         hedefinin panelin İÇİ olması (bkz. `overlayHost.tsx`); bu ikisi
         hedef yine body'ye düştüğünde (sağlayıcısız çağrı) menünün
         tıklanabilir kalmasını ve panelin "dışarı tıklandı, kapan"
         kararından muaf tutulmasını sağlar. */
      data-ask-layer=""
      className={cn(
        "pointer-events-auto fixed z-[60] w-max rounded-[0.6875rem] p-1",
        "max-w-[min(18rem,calc(100vw-1.5rem))]",
        // Opak zemin: yarı saydamda arkadaki satırın yazısı menü öğesine karışıyordu.
        "bg-popover",
        // Kıl payı kenarlık + iki katmanlı gölge: biri temas gölgesi, biri
        // yayılan. Tek gölge düz bir dikdörtgen hissi veriyordu.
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
              // Vurgu TÜM satırı doldurur ve yazı beyaza döner — masaüstü
              // menülerinin seçili satırı böyle; soluk bir zemin yıkaması
              // hangi satırda olduğunu yeterince söylemiyordu.
              // `text-background`, `text-white` DEĞİL: koyu temada marka rengi
              // AÇIK bir tona dönüyor (--brand-text tema başına yeniden
              // tanımlı) ve beyaz yazı o dolgunun üstünde okunmuyordu.
              // `--background` her temada dolgunun karşıtı olduğu için
              // marka dolgusunun güvenli mürekkebi odur (bkz. CLAUDE.md).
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
